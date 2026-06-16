import type { TranslatableBlock } from '../types'

// Distance of a block from the viewport top; drives "visible-first" ordering.
const distanceFromViewport = (el: HTMLElement) => {
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight || 0
  if (rect.bottom >= 0 && rect.top <= vh) return 0 // inside viewport, top priority
  return rect.top < 0 ? vh - rect.top : rect.top // outside, order by distance
}

// Blocks in (and near) the viewport are translated first, so the user sees
// results soonest.
export const orderByViewport = (blocks: TranslatableBlock[]): TranslatableBlock[] =>
  blocks
    .map((block, index) => ({ block, index, d: distanceFromViewport(block.el) }))
    .sort((a, b) => a.d - b.d || a.index - b.index)
    .map((x) => x.block)
