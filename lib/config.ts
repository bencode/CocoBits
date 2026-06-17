import { storage } from 'wxt/utils/storage'
import { defaultShortcut } from './shortcut'
import type { Shortcut } from './shortcut'

// BYOK config: the user brings their own OpenAI-compatible endpoint.
export type AppConfig = {
  baseUrl: string // e.g. https://api.openai.com/v1
  apiKey: string
  model: string
  targetLang: string // target language, e.g. "中文"
  concurrency: number // max parallel translation requests
  hoverEnabled: boolean // hover a block + tap the shortcut to translate it
  hoverShortcut: Shortcut // the key (or combo) that toggles hover translation
}

export const defaultConfig: AppConfig = {
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  targetLang: '中文',
  concurrency: 5,
  hoverEnabled: true,
  hoverShortcut: defaultShortcut,
}

// Clamp to a sane range; falls back to the default for legacy/missing values.
export const resolveConcurrency = (c: AppConfig) =>
  Math.min(10, Math.max(1, Math.round(c.concurrency) || defaultConfig.concurrency))

// Stored in local, not sync, so the API key never propagates across devices.
const configItem = storage.defineItem<AppConfig>('local:config', {
  fallback: defaultConfig,
})

// Merge stored values over defaults so configs saved before a field existed
// (e.g. hoverShortcut) still get its default instead of undefined.
const withDefaults = (value: AppConfig): AppConfig => ({ ...defaultConfig, ...value })

export const getConfig = async () => withDefaults(await configItem.getValue())

export const setConfig = (value: AppConfig) => configItem.setValue(value)

export const watchConfig = (cb: (value: AppConfig) => void) =>
  configItem.watch((value) => cb(withDefaults(value)))

// Whether the config is usable for translation.
export const isConfigReady = (c: AppConfig) =>
  c.baseUrl.trim() !== '' && c.apiKey.trim() !== '' && c.model.trim() !== ''
