import type { TranslatableBlock } from '../types'

export type VisibilityWatcher = { disconnect: () => void }

// Translate on demand: fire onVisible the first time a block enters (or nears)
// the viewport, then stop observing it. rootMargin pre-translates ~one screen
// below the fold so results are ready as the user scrolls.
export const watchVisibility = (
  blocks: TranslatableBlock[],
  onVisible: (block: TranslatableBlock) => void,
  rootMargin = '300px 0px',
): VisibilityWatcher => {
  const byEl = new Map<Element, TranslatableBlock>()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const block = byEl.get(entry.target)
        if (!block) continue
        observer.unobserve(entry.target)
        byEl.delete(entry.target)
        onVisible(block)
      }
    },
    { rootMargin },
  )
  for (const block of blocks) {
    byEl.set(block.el, block)
    observer.observe(block.el)
  }
  return { disconnect: () => observer.disconnect() }
}
