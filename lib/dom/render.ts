import type { TranslatableBlock } from '../types'
import { TRANSLATED_ATTR } from './extract'

const TRANSLATION_CLASS = 'cocobits-translation'
const LOADING_CLASS = 'cocobits-loading'
const STYLE_ID = 'cocobits-style'

// Translation uses span + display:block appended inside the source block, so it
// does not break <p>/<li>/<td> structure or styling. The loading placeholder
// reuses the same left-border look and breathes via a pure-CSS keyframe.
const STYLE = `
.${TRANSLATION_CLASS} {
  display: block;
  margin-top: 4px;
  color: inherit;
  opacity: 0.85;
  border-left: 2px solid rgba(120, 120, 220, 0.4);
  padding-left: 8px;
}
.${LOADING_CLASS} {
  display: block;
  margin-top: 4px;
  color: inherit;
  border-left: 2px solid rgba(120, 120, 220, 0.4);
  padding-left: 8px;
  letter-spacing: 2px;
  animation: cocobits-breathe 1.2s ease-in-out infinite;
}
@keyframes cocobits-breathe {
  0%, 100% { opacity: 0.25; }
  50% { opacity: 0.7; }
}
`

const ensureStyle = () => {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = STYLE
  document.head.appendChild(style)
}

// Show a loading placeholder while a visible block waits for its translation.
// Transient: never sets TRANSLATED_ATTR, so the block can still be translated.
export const renderLoading = (block: TranslatableBlock) => {
  if (block.el.querySelector(`.${LOADING_CLASS}`)) return
  ensureStyle()
  const node = document.createElement('span')
  node.className = LOADING_CLASS
  node.textContent = '···'
  block.el.appendChild(node)
}

// Remove the loading placeholder from a single block (e.g. it scrolled away).
export const removeLoading = (block: TranslatableBlock) => {
  block.el.querySelector(`.${LOADING_CLASS}`)?.remove()
}

// Insert a translation for one block; mark the source to prevent re-translation.
// textContent (never innerHTML) keeps model/page text from injecting markup.
export const renderTranslation = (block: TranslatableBlock, translation: string) => {
  ensureStyle()
  removeLoading(block)
  const node = document.createElement('span')
  node.className = TRANSLATION_CLASS
  node.textContent = translation
  block.el.appendChild(node)
  block.el.setAttribute(TRANSLATED_ATTR, '1')
}

// Remove every loading placeholder still on the page (e.g. after a failure).
export const clearLoading = () => {
  for (const node of document.querySelectorAll(`.${LOADING_CLASS}`)) node.remove()
}

// Revert a single block: drop its translation/loading nodes and marker, so it
// becomes translatable again (used by the hover toggle).
export const revertBlock = (el: HTMLElement) => {
  for (const node of el.querySelectorAll(`.${TRANSLATION_CLASS}, .${LOADING_CLASS}`)) {
    node.remove()
  }
  el.removeAttribute(TRANSLATED_ATTR)
}

// Revert in one shot: remove every translation node, loading placeholder, and marker.
export const revertAll = () => {
  for (const node of document.querySelectorAll(`.${TRANSLATION_CLASS}, .${LOADING_CLASS}`)) {
    node.remove()
  }
  for (const el of document.querySelectorAll(`[${TRANSLATED_ATTR}]`)) {
    el.removeAttribute(TRANSLATED_ATTR)
  }
}

export const hasTranslations = () =>
  document.querySelector(`.${TRANSLATION_CLASS}`) !== null
