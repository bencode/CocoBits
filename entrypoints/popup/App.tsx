import { useEffect, useRef, useState } from 'react'
import { browser } from 'wxt/browser'
import { sendPageCommand } from '@/lib/messaging'
import type { TranslateState } from '@/lib/types'

const initial: TranslateState = { status: 'idle', total: 0, done: 0 }

const statusText = (s: TranslateState) => {
  if (s.status === 'translating') return `Translating… ${s.done}/${s.total}`
  if (s.status === 'done') {
    return s.done < s.total ? `Translated ${s.done}/${s.total} — scroll for more` : `Translated ${s.done} blocks`
  }
  if (s.status === 'error') return `Error: ${s.error ?? ''}`
  return 'Idle'
}

const looksLikePdf = (url: string) => /\.pdf(\?|#|$)/i.test(url) || /\/pdf\//i.test(url)

const openPdfReader = (url?: string) => {
  const base = browser.runtime.getURL('/pdf.html')
  void browser.tabs.create({ url: url ? `${base}?url=${encodeURIComponent(url)}` : base })
}

export const App = () => {
  const [tabId, setTabId] = useState<number>()
  const [tabUrl, setTabUrl] = useState('')
  const [state, setState] = useState<TranslateState>(initial)
  const [reachable, setReachable] = useState(true)
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)

  const refresh = async (id: number) => {
    const reply = await sendPageCommand(id, { type: 'get-state' }).catch(() => undefined)
    setReachable(reply !== undefined)
    if (reply) setState(reply.state)
  }

  useEffect(() => {
    void browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
      const id = tabs[0]?.id
      setTabId(id)
      setTabUrl(tabs[0]?.url ?? '')
      if (id !== undefined) void refresh(id)
    })
    return () => clearInterval(timer.current)
  }, [])

  useEffect(() => {
    if (state.status !== 'translating') clearInterval(timer.current)
  }, [state.status])

  const run = async (type: 'translate-page' | 'revert-page') => {
    if (tabId === undefined) return
    const reply = await sendPageCommand(tabId, { type }).catch(() => undefined)
    if (reply) setState(reply.state)
    if (type === 'translate-page') {
      clearInterval(timer.current)
      timer.current = setInterval(() => void refresh(tabId), 700)
    }
  }

  const busy = state.status === 'translating'
  return (
    <div style={{ width: 260, padding: 16, fontFamily: 'system-ui' }}>
      <h2 style={{ fontSize: 16, margin: '0 0 12px' }}>CocoBits</h2>
      {reachable ? (
        <>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => void run('translate-page')} disabled={busy} style={{ flex: 1, padding: 8, cursor: 'pointer' }}>
              {busy ? 'Translating…' : 'Translate page'}
            </button>
            <button onClick={() => void run('revert-page')} style={{ flex: 1, padding: 8, cursor: 'pointer' }}>
              Revert
            </button>
          </div>
          <div style={{ marginTop: 12, fontSize: 13, color: '#555' }}>{statusText(state)}</div>
        </>
      ) : looksLikePdf(tabUrl) ? (
        <button onClick={() => openPdfReader(tabUrl)} style={{ width: '100%', padding: 8, cursor: 'pointer' }}>
          Translate this PDF
        </button>
      ) : (
        <div style={{ fontSize: 13, color: '#a55' }}>This page can't be translated (e.g. chrome:// or the extension store).</div>
      )}
      <button
        onClick={() => openPdfReader()}
        style={{ marginTop: 16, display: 'block', background: 'none', border: 'none', color: '#36c', cursor: 'pointer', padding: 0, fontSize: 13 }}
      >
        Open PDF translator →
      </button>
      <button
        onClick={() => void browser.runtime.openOptionsPage()}
        style={{ marginTop: 10, display: 'block', background: 'none', border: 'none', color: '#36c', cursor: 'pointer', padding: 0, fontSize: 13 }}
      >
        Open settings →
      </button>
    </div>
  )
}
