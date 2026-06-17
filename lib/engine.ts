import { uniqueTexts } from './batch'
import { createBatchQueue } from './batch-queue'
import { getConfig, resolveConcurrency } from './config'
import { extractBlocks } from './dom/extract'
import { removeLoading, renderLoading, renderTranslation, revertAll } from './dom/render'
import { watchVisibility } from './dom/visible'
import { requestTranslate } from './messaging'
import type { TranslatableBlock, TranslateState } from './types'

const BATCH_SIZE = 12 // segments per API request
const FLUSH_DELAY = 150 // ms to coalesce blocks entering the viewport in bursts

const idle = (): TranslateState => ({ status: 'idle', total: 0, done: 0 })

type Session = { stop: () => void }

// Render every discovered block whose translation has arrived; afterRender lets
// the caller stop tracking each rendered block. Returns the rendered count.
const renderReady = (
  blocks: TranslatableBlock[],
  map: Map<string, string>,
  rendered: Set<string>,
  afterRender: (block: TranslatableBlock) => void,
): number => {
  for (const b of blocks) {
    if (rendered.has(b.id)) continue
    const t = map.get(b.text)
    if (t === undefined) continue
    renderTranslation(b, t)
    rendered.add(b.id)
    afterRender(b)
  }
  return rendered.size
}

// Lazy page-translation engine: blocks are translated only as they scroll into
// view. Holds state and at most one active session.
export const createEngine = () => {
  let state = idle()
  let session: Session | null = null
  let starting = false // guards the async gap in translate()

  const start = (blocks: TranslatableBlock[], concurrency: number): Session => {
    const map = new Map<string, string>()
    const rendered = new Set<string>()
    const requested = new Set<string>() // texts already sent, to avoid duplicates
    const wanted = new Set<TranslatableBlock>() // blocks still in/near the viewport
    let lastError = '' // most recent batch failure, surfaced only if nothing renders

    // Once a block is rendered we no longer need to observe it or want it.
    const afterRender = (b: TranslatableBlock) => {
      wanted.delete(b)
      watcher.release(b)
    }

    const onFlush = async (batch: TranslatableBlock[]) => {
      // Cancel-before-send: only translate blocks still near the viewport.
      const live = batch.filter((b) => wanted.has(b))
      const texts = uniqueTexts(live).filter((t) => !requested.has(t) && !map.has(t))
      texts.forEach((t) => requested.add(t))
      if (texts.length > 0) {
        const res = await requestTranslate(texts)
        if (!res.ok) {
          // Per-batch tolerance: drop just this batch, keep translating the rest.
          lastError = res.error
          live.forEach((b) => { if (!rendered.has(b.id)) removeLoading(b) })
          return
        }
        texts.forEach((t, i) => map.set(t, res.translations[i] ?? t))
      }
      state = { ...state, status: 'translating', done: renderReady(blocks, map, rendered, afterRender) }
    }

    const queue = createBatchQueue<TranslatableBlock>({
      size: BATCH_SIZE,
      concurrency,
      delay: FLUSH_DELAY,
      onFlush,
      onDrain: () => {
        state = rendered.size === 0 && lastError
          ? { status: 'error', total: blocks.length, done: 0, error: lastError }
          : { status: 'done', total: blocks.length, done: rendered.size }
      },
    })

    const watcher = watchVisibility(blocks, {
      onEnter: (b) => {
        wanted.add(b)
        if (!map.has(b.text) && !rendered.has(b.id)) renderLoading(b)
        queue.push(b)
      },
      onLeave: (b) => {
        wanted.delete(b)
        if (!rendered.has(b.id)) removeLoading(b)
      },
    })
    return { stop: () => { watcher.disconnect(); queue.clear() } }
  }

  const translate = async () => {
    if (session || starting) return state
    const blocks = extractBlocks()
    if (blocks.length === 0) {
      state = { status: 'done', total: 0, done: 0 }
      return state
    }
    state = { status: 'translating', total: blocks.length, done: 0 }
    starting = true
    const concurrency = resolveConcurrency(await getConfig())
    session = start(blocks, concurrency)
    starting = false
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
