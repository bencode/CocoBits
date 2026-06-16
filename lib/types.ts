// Core types shared across content / background / UI.

// A translatable block: the full text of one block-level element.
export type TranslatableBlock = {
  id: string // stable id, used for re-insertion and dedupe marking
  text: string // full source text after merging inline nodes
  el: HTMLElement // translation is inserted into this element
}

// Translation task status, surfaced in the popup.
export type TranslateStatus = 'idle' | 'translating' | 'done' | 'error'

export type TranslateState = {
  status: TranslateStatus
  total: number
  done: number
  error?: string
}
