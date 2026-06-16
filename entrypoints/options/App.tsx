import { useEffect, useState } from 'react'
import { defaultConfig, getConfig, setConfig } from '@/lib/config'
import type { AppConfig } from '@/lib/config'
import { Field } from './Field'

export const App = () => {
  const [cfg, setCfg] = useState<AppConfig>(defaultConfig)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    void getConfig().then(setCfg)
  }, [])

  const update = (patch: Partial<AppConfig>) => {
    setCfg((c) => ({ ...c, ...patch }))
    setSaved(false)
  }

  const save = async () => {
    await setConfig(cfg)
    setSaved(true)
  }

  return (
    <div style={{ maxWidth: 520, margin: '40px auto', fontFamily: 'system-ui', padding: '0 16px' }}>
      <h1 style={{ fontSize: 20 }}>CocoBits Settings</h1>
      <p style={{ color: '#666', fontSize: 13 }}>
        Bring your own API key (BYOK). Works with any OpenAI-compatible endpoint: OpenAI, DeepSeek,
        Zhipu, local Ollama, and more.
      </p>
      <Field
        label="API Base URL"
        value={cfg.baseUrl}
        placeholder="https://api.openai.com/v1"
        hint="OpenAI-compatible base URL, without /chat/completions"
        onChange={(v) => update({ baseUrl: v })}
      />
      <Field
        label="API Key"
        type="password"
        value={cfg.apiKey}
        placeholder="sk-..."
        hint="Stored locally on this device (storage.local) and never synced"
        onChange={(v) => update({ apiKey: v })}
      />
      <Field label="Model" value={cfg.model} placeholder="gpt-4o-mini" onChange={(v) => update({ model: v })} />
      <Field label="Target language" value={cfg.targetLang} placeholder="中文" onChange={(v) => update({ targetLang: v })} />
      <button onClick={save} style={{ padding: '8px 20px', fontSize: 14, cursor: 'pointer' }}>
        Save
      </button>
      {saved ? <span style={{ marginLeft: 12, color: '#2a8' }}>Saved ✓</span> : null}
    </div>
  )
}
