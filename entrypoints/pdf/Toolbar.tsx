import { useState } from 'react'

type Props = {
  fileName: string
  currentPage: number
  totalPages: number
  zoom: number
  autoTranslate: boolean
  onJump: (page: number) => void
  onZoom: (zoom: number) => void
  onFitWidth: () => void
  onToggleAuto: (on: boolean) => void
}

const ZOOM_STEP = 0.2
const clampZoom = (z: number) => Math.min(3, Math.max(0.4, Math.round(z * 100) / 100))

export const Toolbar = ({
  fileName, currentPage, totalPages, zoom, autoTranslate, onJump, onZoom, onFitWidth, onToggleAuto,
}: Props) => {
  const [draft, setDraft] = useState('')
  const value = draft || String(currentPage)

  const commitJump = () => {
    const n = parseInt(value, 10)
    if (n >= 1 && n <= totalPages) onJump(n)
    setDraft('')
  }

  return (
    <header style={bar}>
      <strong style={{ flex: 'none' }}>CocoBits PDF</strong>
      <span style={{ flex: 1, color: '#888', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {fileName}
      </span>

      <div style={group}>
        <button style={icon} onClick={() => onJump(Math.max(1, currentPage - 1))} aria-label="Previous page">‹</button>
        <input
          value={value}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
          onBlur={commitJump}
          onKeyDown={(e) => e.key === 'Enter' && commitJump()}
          style={pageInput}
        />
        <span style={{ color: '#888', fontSize: 13 }}>/ {totalPages}</span>
        <button style={icon} onClick={() => onJump(Math.min(totalPages, currentPage + 1))} aria-label="Next page">›</button>
      </div>

      <div style={group}>
        <button style={icon} onClick={() => onZoom(clampZoom(zoom - ZOOM_STEP))} aria-label="Zoom out">−</button>
        <span style={{ width: 44, textAlign: 'center', fontSize: 13, color: '#555' }}>{Math.round(zoom * 100)}%</span>
        <button style={icon} onClick={() => onZoom(clampZoom(zoom + ZOOM_STEP))} aria-label="Zoom in">+</button>
        <button style={textBtn} onClick={onFitWidth}>Fit width</button>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#555', flex: 'none' }}>
        <input type="checkbox" checked={autoTranslate} onChange={(e) => onToggleAuto(e.target.checked)} />
        Auto-translate
      </label>
    </header>
  )
}

const bar: React.CSSProperties = {
  position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', gap: 16,
  padding: '8px 18px', background: '#fff', borderBottom: '1px solid #ececef',
}
const group: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 4, flex: 'none' }
const icon: React.CSSProperties = {
  width: 28, height: 28, border: '1px solid #ddd', borderRadius: 6, background: '#fff',
  cursor: 'pointer', fontSize: 16, lineHeight: 1, color: '#333',
}
const textBtn: React.CSSProperties = {
  height: 28, padding: '0 10px', border: '1px solid #ddd', borderRadius: 6, background: '#fff',
  cursor: 'pointer', fontSize: 13, color: '#333',
}
const pageInput: React.CSSProperties = {
  width: 40, height: 28, textAlign: 'center', border: '1px solid #ddd', borderRadius: 6, fontSize: 13,
}
