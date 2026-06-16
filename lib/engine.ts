import { chunk, mapLimit, uniqueTexts } from './batch'
import { extractBlocks } from './dom/extract'
import { renderTranslation, revertAll } from './dom/render'
import { orderByViewport } from './dom/visible'
import { requestTranslate } from './messaging'
import type { TranslatableBlock, TranslateState } from './types'

const BATCH_SIZE = 12 // segments per API request
const CONCURRENCY = 3 // max concurrent requests

const idle = (): TranslateState => ({ status: 'idle', total: 0, done: 0 })

// Page translation engine: holds state, exposes translate / revert / query.
export const createEngine = () => {
  let state = idle()
  let running = false

  // After a batch arrives, render every block that now has a translation and
  // is not yet rendered (in viewport-priority order).
  const flush = (
    blocks: TranslatableBlock[],
    map: Map<string, string>,
    rendered: Set<string>,
  ) => {
    for (const b of blocks) {
      if (rendered.has(b.id)) continue
      const t = map.get(b.text)
      if (t === undefined) continue
      renderTranslation(b, t)
      rendered.add(b.id)
    }
    state = { ...state, done: rendered.size }
  }

  const translate = async () => {
    if (running) return state
    running = true
    const blocks = orderByViewport(extractBlocks())
    state = { status: 'translating', total: blocks.length, done: 0 }
    const map = new Map<string, string>()
    const rendered = new Set<string>()
    try {
      await mapLimit(chunk(uniqueTexts(blocks), BATCH_SIZE), CONCURRENCY, async (batch) => {
        const res = await requestTranslate(batch)
        if (!res.ok) throw new Error(res.error)
        batch.forEach((t, i) => map.set(t, res.translations[i] ?? t))
        flush(blocks, map, rendered)
      })
      state = { status: 'done', total: blocks.length, done: rendered.size }
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e)
      state = { status: 'error', total: blocks.length, done: rendered.size, error }
    } finally {
      running = false
    }
    return state
  }

  const revert = () => {
    revertAll()
    state = idle()
    return state
  }

  return { translate, revert, getState: () => state }
}
