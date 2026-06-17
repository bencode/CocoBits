import type { TranslatableBlock } from '../types'

export type VisibilityWatcher = {
  disconnect: () => void
  release: (block: TranslatableBlock) => void // stop tracking a block once handled
}

type Handlers = {
  onEnter: (block: TranslatableBlock) => void
  onLeave: (block: TranslatableBlock) => void
}

// Track each block's viewport membership both ways: onEnter fires as a block
// enters (or nears) the viewport, onLeave as it exits. rootMargin keeps ~one
// screen of slack so results are ready just before the user reaches them, and
// a block must travel that far back out before it counts as "left". Callers
// release() a block once it no longer needs tracking (e.g. after rendering).
export const watchVisibility = (
  blocks: TranslatableBlock[],
  { onEnter, onLeave }: Handlers,
  rootMargin = '300px 0px',
): VisibilityWatcher => {
  const byEl = new Map<Element, TranslatableBlock>()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const block = byEl.get(entry.target)
        if (!block) continue
        if (entry.isIntersecting) onEnter(block)
        else onLeave(block)
      }
    },
    { rootMargin },
  )
  for (const block of blocks) {
    byEl.set(block.el, block)
    observer.observe(block.el)
  }
  return {
    disconnect: () => observer.disconnect(),
    release: (block) => {
      observer.unobserve(block.el)
      byEl.delete(block.el)
    },
  }
}
