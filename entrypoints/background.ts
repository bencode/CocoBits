import { defineBackground } from 'wxt/utils/define-background'
import { getConfig, isConfigReady } from '@/lib/config'
import { onTranslate } from '@/lib/messaging'
import type { TranslateResponse } from '@/lib/messaging'
import { translateTexts } from '@/lib/translator'

// Service worker: handles translation requests centrally. The API key lives here
// and stays out of the page context, avoiding page CSP/CORS restrictions.
export default defineBackground(() => {
  onTranslate(async (texts): Promise<TranslateResponse> => {
    const config = await getConfig()
    if (!isConfigReady(config)) {
      return { ok: false, error: 'API key not configured. Open Settings to set it up.' }
    }
    try {
      const translations = await translateTexts(texts, config)
      return { ok: true, translations }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) }
    }
  })
})
