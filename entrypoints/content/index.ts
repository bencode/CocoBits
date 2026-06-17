import { defineContentScript } from 'wxt/utils/define-content-script'
import { getConfig, watchConfig } from '@/lib/config'
import type { AppConfig } from '@/lib/config'
import { setupHoverTranslate } from '@/lib/dom/hover'
import type { HoverTranslator } from '@/lib/dom/hover'
import { createEngine } from '@/lib/engine'
import { onPageCommand } from '@/lib/messaging'

// Content script: orchestrates extract → translate → render, responds to page
// commands from the popup, and wires the hold-to-hover single-block translator.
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

    // Rebuild the hover translator whenever its settings change (live, no reload).
    let hover: HoverTranslator | null = null
    const applyHover = (cfg: AppConfig) => {
      hover?.disconnect()
      hover = cfg.hoverEnabled ? setupHoverTranslate(cfg.hoverShortcut) : null
    }
    void getConfig().then(applyHover)
    watchConfig(applyHover)
  },
})
