import { defineContentScript } from 'wxt/utils/define-content-script'
import { createEngine } from '@/lib/engine'
import { onPageCommand } from '@/lib/messaging'

// Content script: orchestrates extract → translate → render, and responds to
// page commands sent by the popup.
export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    const engine = createEngine()
    onPageCommand((cmd) => {
      if (cmd.type === 'translate-page') void engine.translate()
      else if (cmd.type === 'revert-page') engine.revert()
      return { state: engine.getState() }
    })
  },
})
