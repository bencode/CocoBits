import { useState } from 'react'
import { fetchPdfBytes } from '@/lib/pdf/extract-pdf'

type Props = { onBytes: (bytes: ArrayBuffer) => void }

// Three ways in: pick a file, drop a file, or paste a PDF link.
export const Dropzone = ({ onBytes }: Props) => {
  const [over, setOver] = useState(false)
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')

  const fromFile = (file: File | undefined) => {
    if (file) void file.arrayBuffer().then(onBytes)
  }

  const openUrl = () => {
    if (!url.trim()) return
    setErr('')
    fetchPdfBytes(url.trim())
      .then(onBytes)
      .catch((e) => setErr(`${e instanceof Error ? e.message : e} — this PDF may block cross-site reads; download it and drop it in.`))
  }

  return (
    <div style={{ marginTop: 60 }}>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); fromFile(e.dataTransfer.files[0]) }}
        style={{
          border: `2px dashed ${over ? '#69c' : '#ccc'}`, borderRadius: 12, padding: '48px 24px',
          textAlign: 'center', background: over ? '#f2f7ff' : '#fafafa',
        }}
      >
        <p style={{ margin: 0, color: '#555' }}>Drop a PDF here, or</p>
        <label style={{ display: 'inline-block', marginTop: 12, padding: '8px 18px', border: '1px solid #ccc', borderRadius: 8, cursor: 'pointer' }}>
          Choose file
          <input type="file" accept="application/pdf,.pdf" hidden onChange={(e) => fromFile(e.target.files?.[0])} />
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && openUrl()}
          placeholder="Or paste a PDF link (arxiv, etc.)"
          style={{ flex: 1, padding: 8, fontSize: 14, boxSizing: 'border-box' }}
        />
        <button onClick={openUrl} style={{ padding: '8px 18px', cursor: 'pointer' }}>Open</button>
      </div>
      {err ? <p style={{ color: '#a33', fontSize: 13 }}>{err}</p> : null}
    </div>
  )
}
