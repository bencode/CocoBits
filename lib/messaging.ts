import { browser } from 'wxt/browser'
import type { TranslateState } from './types'

// content → background: batch translation request.
export type TranslateRequest = { type: 'translate'; texts: string[] }

export type TranslateResponse =
  | { ok: true; translations: string[] }
  | { ok: false; error: string }

// popup → content: page-level commands.
export type PageCommand =
  | { type: 'translate-page' }
  | { type: 'revert-page' }
  | { type: 'get-state' }

// content replies to every PageCommand with the current state.
export type PageReply = { state: TranslateState }

// Called by content: send a translation request to the background.
export const requestTranslate = (texts: string[]) =>
  browser.runtime.sendMessage({ type: 'translate', texts } satisfies TranslateRequest) as Promise<TranslateResponse>

// Called by popup: send a command to a given tab's content script.
export const sendPageCommand = (tabId: number, cmd: PageCommand) =>
  browser.tabs.sendMessage(tabId, cmd) as Promise<PageReply>

// Background registers the translation handler (return true to keep the channel
// open for the async sendResponse).
export const onTranslate = (
  handler: (texts: string[]) => Promise<TranslateResponse>,
) => {
  browser.runtime.onMessage.addListener((msg: TranslateRequest, _sender, sendResponse) => {
    if (msg?.type !== 'translate') return undefined
    handler(msg.texts).then(sendResponse)
    return true
  })
}

// Content registers the page-command handler.
export const onPageCommand = (
  handler: (cmd: PageCommand) => PageReply,
) => {
  browser.runtime.onMessage.addListener((msg: PageCommand, _sender, sendResponse) => {
    if (msg?.type !== 'translate-page' && msg?.type !== 'revert-page' && msg?.type !== 'get-state') {
      return undefined
    }
    sendResponse(handler(msg))
    return true
  })
}
