import { requestTranslate } from '../messaging'
import { isLoneModifier, matchesShortcut } from '../shortcut'
import type { Shortcut } from '../shortcut'
import { blockFrom, closestBlockElement, TRANSLATED_ATTR } from './extract'
import type { TranslatableBlock } from '../types'
import { removeLoading, renderLoading, renderTranslation, revertBlock } from './render'

export type HoverTranslator = { disconnect: () => void }

// Rest the pointer on a paragraph, then tap the shortcut to translate just that
// block; tap again on the same block to remove it (toggle). Press, not hold —
// movement only tracks which block is under the cursor.
export const setupHoverTranslate = (shortcut: Shortcut): HoverTranslator => {
  const inFlight = new WeakSet<Element>() // a request is pending for this block
  // Per-block generation: every toggle bumps it; a request renders only if its
  // generation is still current, so rapid taps can't double-render.
  const gen = new WeakMap<Element, number>()
  let last: Element | null = null

  const bump = (el: Element) => {
    const g = (gen.get(el) ?? 0) + 1
    gen.set(el, g)
    return g
  }

  const translate = async (el: Element, block: TranslatableBlock) => {
    inFlight.add(el)
    const myGen = bump(el)
    renderLoading(block)
    const res = await requestTranslate([block.text])
    inFlight.delete(el)
    if (gen.get(el) !== myGen || !res.ok) return removeLoading(block) // superseded / cancelled / failed
    renderTranslation(block, res.translations[0] ?? block.text)
  }

  const onMove = (e: MouseEvent) => {
    last = e.target as Element | null
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat || !matchesShortcut(shortcut, e)) return
    const el = last && closestBlockElement(last)
    if (!el) return
    if (!isLoneModifier(shortcut)) e.preventDefault() // best-effort for combos
    if (el.hasAttribute(TRANSLATED_ATTR) || inFlight.has(el)) {
      bump(el) // invalidate any pending request
      inFlight.delete(el)
      revertBlock(el)
      return
    }
    const block = blockFrom(el)
    if (block) void translate(el, block)
  }

  document.addEventListener('mousemove', onMove, true)
  document.addEventListener('keydown', onKeyDown, true)
  return {
    disconnect: () => {
      document.removeEventListener('mousemove', onMove, true)
      document.removeEventListener('keydown', onKeyDown, true)
    },
  }
}
