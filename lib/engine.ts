import { uniqueTexts } from './batch'
import { createBatchQueue } from './batch-queue'
import { extractBlocks } from './dom/extract'
import { renderTranslation, revertAll } from './dom/render'
import { watchVisibility } from './dom/visible'
import { requestTranslate } from './messaging'
import type { TranslatableBlock, TranslateState } from './types'

const BATCH_SIZE = 12 // segments per API request
const CONCURRENCY = 3 // max concurrent requests
const FLUSH_DELAY = 150 // ms to coalesce blocks entering the viewport in bursts

const idle = (): TranslateState => ({ status: 'idle', total: 0, done: 0 })

type Session = { stop: () => void }

// Render every discovered block whose translation has arrived; return the count.
const renderReady = (
  blocks: TranslatableBlock[],
  map: Map<string, string>,
  rendered: Set<string>,
): number => {
  for (const b of blocks) {
    if (rendered.has(b.id)) continue
    const t = map.get(b.text)
    if (t === undefined) continue
    renderTranslation(b, t)
    rendered.add(b.id)
  }
  return rendered.size
}

// Lazy page-translation engine: blocks are translated only as they scroll into
// view. Holds state and at most one active session.
export const createEngine = () => {
  let state = idle()
  let session: Session | null = null

  const start = (blocks: TranslatableBlock[]): Session => {
    const map = new Map<string, string>()
    const rendered = new Set<string>()
    const requested = new Set<string>() // texts already sent, to avoid duplicates
    let failed = false

    const fail = (error: string) => {
      failed = true
      watcher.disconnect()
      queue.clear()
      state = { status: 'error', total: blocks.length, done: rendered.size, error }
    }

    const onFlush = async (batch: TranslatableBlock[]) => {
      if (failed) return
      const texts = uniqueTexts(batch).filter((t) => !requested.has(t) && !map.has(t))
      texts.forEach((t) => requested.add(t))
      if (texts.length > 0) {
        const res = await requestTranslate(texts)
        if (!res.ok) return fail(res.error)
        texts.forEach((t, i) => map.set(t, res.translations[i] ?? t))
      }
      state = { ...state, status: 'translating', done: renderReady(blocks, map, rendered) }
    }

    const queue = createBatchQueue<TranslatableBlock>({
      size: BATCH_SIZE,
      concurrency: CONCURRENCY,
      delay: FLUSH_DELAY,
      onFlush,
      onDrain: () => {
        if (!failed) state = { status: 'done', total: blocks.length, done: rendered.size }
      },
    })

    const watcher = watchVisibility(blocks, (b) => queue.push(b))
    return { stop: () => { watcher.disconnect(); queue.clear() } }
  }

  const translate = () => {
    if (session) return state
    const blocks = extractBlocks()
    if (blocks.length === 0) {
      state = { status: 'done', total: 0, done: 0 }
      return state
    }
    state = { status: 'translating', total: blocks.length, done: 0 }
    session = start(blocks)
    return state
  }

  const revert = () => {
    session?.stop()
    session = null
    revertAll()
    state = idle()
    return state
  }

  return { translate, revert, getState: () => state }
}
