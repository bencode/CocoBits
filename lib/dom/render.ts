import type { TranslatableBlock } from '../types'
import { TRANSLATED_ATTR } from './extract'

const TRANSLATION_CLASS = 'cocobits-translation'
const STYLE_ID = 'cocobits-style'

// Translation uses span + display:block appended inside the source block, so it
// does not break <p>/<li>/<td> structure or styling.
const STYLE = `
.${TRANSLATION_CLASS} {
  display: block;
  margin-top: 4px;
  color: inherit;
  opacity: 0.85;
  border-left: 2px solid rgba(120, 120, 220, 0.4);
  padding-left: 8px;
}
`

const ensureStyle = () => {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = STYLE
  document.head.appendChild(style)
}

// Insert a translation for one block; mark the source to prevent re-translation.
// textContent (never innerHTML) keeps model/page text from injecting markup.
export const renderTranslation = (block: TranslatableBlock, translation: string) => {
  ensureStyle()
  const node = document.createElement('span')
  node.className = TRANSLATION_CLASS
  node.textContent = translation
  block.el.appendChild(node)
  block.el.setAttribute(TRANSLATED_ATTR, '1')
}

// Revert in one shot: remove every translation node and marker.
export const revertAll = () => {
  for (const node of document.querySelectorAll(`.${TRANSLATION_CLASS}`)) node.remove()
  for (const el of document.querySelectorAll(`[${TRANSLATED_ATTR}]`)) {
    el.removeAttribute(TRANSLATED_ATTR)
  }
}

export const hasTranslations = () =>
  document.querySelector(`.${TRANSLATION_CLASS}`) !== null
