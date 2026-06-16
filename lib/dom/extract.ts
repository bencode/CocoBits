import type { TranslatableBlock } from '../types'

// Translate per block-level element: innerText naturally merges text split by
// inline tags back into a full sentence.
const BLOCK_SELECTOR =
  'p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, dd, dt, figcaption, summary, caption'

// Text inside these containers is never translated (code / editable / vector).
const SKIP_ANCESTOR =
  'code, pre, kbd, samp, textarea, svg, [contenteditable=""], [contenteditable="true"]'

export const TRANSLATED_ATTR = 'data-cocobits-translated'

const hasLetters = (s: string) => /\p{L}/u.test(s)

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim()

// Leaf block: contains no smaller block candidate, avoiding parent/child double
// translation.
const isLeafBlock = (el: HTMLElement) => el.querySelector(BLOCK_SELECTOR) === null

const isTranslatable = (el: HTMLElement) =>
  !el.hasAttribute(TRANSLATED_ATTR) &&
  el.closest(SKIP_ANCESTOR) === null &&
  isLeafBlock(el)

// Walk the whole page and produce translatable blocks (in document order),
// before dedupe.
export const extractBlocks = (root: ParentNode = document.body): TranslatableBlock[] => {
  const blocks: TranslatableBlock[] = []
  let counter = 0
  for (const el of root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)) {
    if (!isTranslatable(el)) continue
    const text = normalize(el.innerText)
    if (text.length === 0 || !hasLetters(text)) continue
    blocks.push({ id: `cb-${counter++}`, text, el })
  }
  return blocks
}
