import { storage } from 'wxt/utils/storage'

// BYOK config: the user brings their own OpenAI-compatible endpoint.
export type AppConfig = {
  baseUrl: string // e.g. https://api.openai.com/v1
  apiKey: string
  model: string
  targetLang: string // target language, e.g. "中文"
}

export const defaultConfig: AppConfig = {
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  targetLang: '中文',
}

// Stored in local, not sync, so the API key never propagates across devices.
const configItem = storage.defineItem<AppConfig>('local:config', {
  fallback: defaultConfig,
})

export const getConfig = () => configItem.getValue()

export const setConfig = (value: AppConfig) => configItem.setValue(value)

export const watchConfig = (cb: (value: AppConfig) => void) =>
  configItem.watch(cb)

// Whether the config is usable for translation.
export const isConfigReady = (c: AppConfig) =>
  c.baseUrl.trim() !== '' && c.apiKey.trim() !== '' && c.model.trim() !== ''
