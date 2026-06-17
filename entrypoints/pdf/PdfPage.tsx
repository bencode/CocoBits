import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfPage as PdfPageData } from '@/lib/pdf/extract-pdf'
import type { Scheduler } from '@/lib/translate/scheduler'

type Props = {
  doc: PDFDocumentProxy
  page: PdfPageData
  colWidth: number
  scheduler: Scheduler
  currentPage: number
  autoTranslate: boolean
}

const GAP = 10 // px between stacked translations after overflow push

export const PdfPage = ({ doc, page, colWidth, scheduler, currentPage, autoTranslate }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paraRefs = useRef<(HTMLDivElement | null)[]>([])
  const startedRef = useRef(false)
  const [started, setStarted] = useState(false)
  const [errored, setErrored] = useState(false)
  const [results, setResults] = useState<(string | null)[]>(() => page.paras.map(() => null))
  const [tops, setTops] = useState<number[]>([])

  const canvasH = (colWidth * page.height) / page.width
  const empty = page.paras.length === 0

  // Render the page to canvas (re-render on zoom / colWidth change).
  useEffect(() => {
    let cancelled = false
    void doc.getPage(page.index).then((p) => {
      const canvas = canvasRef.current
      if (cancelled || !canvas) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const viewport = p.getViewport({ scale: (colWidth / page.width) * dpr })
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')
      if (ctx) void p.render({ canvas, canvasContext: ctx, viewport }).promise
    })
    return () => { cancelled = true }
  }, [colWidth])

  // Submit each not-yet-translated paragraph; results stream in one by one.
  const translateMissing = () => {
    setStarted(true)
    startedRef.current = true
    setErrored(false)
    const priority = -Math.abs(page.index - currentPage)
    results.forEach((r, i) => {
      if (r !== null) return
      const para = page.paras[i]
      if (!para) return
      scheduler.submit(
        para.text,
        priority,
        (t) => setResults((prev) => (prev[i] === t ? prev : prev.map((v, j) => (j === i ? t : v)))),
        () => setErrored(true),
      )
    })
  }

  // Auto-translate when the page mounts into the render window (if enabled).
  useEffect(() => {
    if (!empty && autoTranslate && !startedRef.current) translateMissing()
  }, [autoTranslate])

  // Anchor each translation at its paragraph position, pushing down to avoid overlap.
  useLayoutEffect(() => {
    if (!started) return
    let cursor = 0
    setTops(
      page.paras.map((p, i) => {
        const top = Math.max(p.topFrac * canvasH, cursor)
        cursor = top + (paraRefs.current[i]?.offsetHeight ?? 0) + GAP
        return top
      }),
    )
  }, [results, canvasH, started])

  const rightH = Math.max(canvasH, tops.length ? (tops.at(-1) ?? 0) + 160 : canvasH)

  return (
    <div>
      <div style={{ color: '#bbb', fontSize: 12, margin: '0 0 6px' }}>Page {page.index}</div>
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', marginBottom: 28 }}>
        <div style={{ width: colWidth, height: canvasH, flex: 'none', background: '#fff', boxShadow: '0 1px 5px rgba(0,0,0,0.12)' }}>
          <canvas ref={canvasRef} style={{ width: colWidth, height: canvasH, display: 'block' }} />
        </div>

        <div style={{ width: colWidth, position: 'relative', minHeight: canvasH, height: started ? rightH : canvasH }}>
          {empty ? (
            <p style={note}>No translatable text on this page</p>
          ) : !started ? (
            <button style={pageBtn} onClick={translateMissing}>Translate page</button>
          ) : (
            <>
              {errored ? (
                <button
                  style={{ ...pageBtn, position: 'absolute', top: 0, right: 0, zIndex: 1, marginTop: 0, color: '#a33', borderColor: '#e0b4b4' }}
                  onClick={translateMissing}
                >
                  Some failed · Retry
                </button>
              ) : null}
              {page.paras.map((p, i) => (
                <div
                  key={i}
                  ref={(el) => { paraRefs.current[i] = el }}
                  style={{
                    position: 'absolute', top: tops[i] ?? p.topFrac * canvasH, left: 0, width: '100%',
                    lineHeight: 1.6, fontSize: 15, color: results[i] !== null ? '#1a1a1a' : '#aaa',
                  }}
                >
                  {results[i] !== null ? results[i] : 'Translating...'}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const note: React.CSSProperties = { color: '#bbb', fontSize: 14, marginTop: 8 }
const pageBtn: React.CSSProperties = {
  marginTop: 8, padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6,
  background: '#fff', cursor: 'pointer', fontSize: 13, color: '#555',
}
