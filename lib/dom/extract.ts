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

let counter = 0

// Build a TranslatableBlock from an element, or null if it isn't translatable.
const toBlock = (el: HTMLElement): TranslatableBlock | null => {
  if (!isTranslatable(el)) return null
  const text = normalize(el.innerText)
  if (text.length === 0 || !hasLetters(text)) return null
  return { id: `cb-${counter++}`, text, el }
}

// Walk the whole page and produce translatable blocks (in document order),
// before dedupe.
export const extractBlocks = (root: ParentNode = document.body): TranslatableBlock[] => {
  const blocks: TranslatableBlock[] = []
  for (const el of root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)) {
    const block = toBlock(el)
    if (block) blocks.push(block)
  }
  return blocks
}

// Nearest block-level ancestor (translated or not) — used to locate the block
// under the pointer regardless of its current state.
export const closestBlockElement = (start: Element): HTMLElement | null =>
  start.closest<HTMLElement>(BLOCK_SELECTOR)

// Build a translatable block from an already-resolved block element.
export const blockFrom = (el: HTMLElement): TranslatableBlock | null => toBlock(el)
