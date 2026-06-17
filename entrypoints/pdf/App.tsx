import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { getConfig, resolveConcurrency } from '@/lib/config'
import { requestTranslate } from '@/lib/messaging'
import { fetchPdfBytes, loadPdf } from '@/lib/pdf/extract-pdf'
import type { PdfPage as PdfPageData } from '@/lib/pdf/extract-pdf'
import { cumulativeOffsets, estimateHeights, visibleWindow } from '@/lib/pdf/layout'
import { createScheduler } from '@/lib/translate/scheduler'
import type { Scheduler } from '@/lib/translate/scheduler'
import { Dropzone } from './Dropzone'
import { PdfPage } from './PdfPage'
import { Toolbar } from './Toolbar'

type Status = 'idle' | 'loading' | 'ready' | 'error'

const COL_GAP = 24
const BUFFER = 2 // pages mounted beyond each edge of the viewport
const BATCH_SIZE = 8 // segments per request; smaller = snappier streaming

const apiTranslate = async (texts: string[]): Promise<string[]> => {
  const res = await requestTranslate(texts)
  if (!res.ok) throw new Error(res.error)
  return res.translations
}

export const App = () => {
  const [status, setStatus] = useState<Status>('idle')
  const [doc, setDoc] = useState<PDFDocumentProxy>()
  const [pages, setPages] = useState<PdfPageData[]>([])
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')
  const [scheduler, setScheduler] = useState<Scheduler>()

  const [viewportW, setViewportW] = useState(window.innerWidth)
  const [zoom, setZoom] = useState(1)
  const [autoTranslate, setAutoTranslate] = useState(true)
  const [win, setWin] = useState<[number, number]>([0, -1])
  const [currentPage, setCurrentPage] = useState(1)

  const scrollRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef(1)

  useEffect(() => {
    void getConfig().then((c) =>
      setScheduler(createScheduler({ concurrency: resolveConcurrency(c), batchSize: BATCH_SIZE, translate: apiTranslate })),
    )
    const onResize = () => setViewportW(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const colWidth = useMemo(() => {
    const base = (Math.min(viewportW, 1680) - 48 - COL_GAP) / 2
    return Math.max(260, Math.round(base * zoom))
  }, [viewportW, zoom])

  const offsets = useMemo(() => cumulativeOffsets(estimateHeights(pages, colWidth)), [pages, colWidth])
  const totalH = offsets.at(-1) ?? 0

  const load = async (bytes: ArrayBuffer, name = '') => {
    setStatus('loading')
    setError('')
    setFileName(name)
    try {
      const loaded = await loadPdf(bytes)
      setDoc(loaded.doc)
      setPages(loaded.pages)
      setStatus('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setStatus('error')
    }
  }

  useEffect(() => {
    const url = new URLSearchParams(location.search).get('url')
    if (!url) return
    void fetchPdfBytes(url)
      .then((b) => load(b, url.split('/').pop() || url))
      .catch((e) => {
        setError(`${e instanceof Error ? e.message : e} — this PDF may block cross-site reads; download it and drop it in.`)
        setStatus('error')
      })
  }, [])

  // Recompute the mounted window + current page from scroll position.
  const recompute = () => {
    const el = scrollRef.current
    if (!el || pages.length === 0) return
    const [f, l] = visibleWindow(offsets, el.scrollTop, el.clientHeight, BUFFER)
    setWin((prev) => (prev[0] === f && prev[1] === l ? prev : [f, l]))
    let i = 0
    while (i < pages.length - 1 && (offsets[i + 1] ?? 0) <= el.scrollTop + 4) i++
    currentRef.current = i + 1
    setCurrentPage(i + 1)
  }

  // rAF-throttled scroll handler.
  const ticking = useRef(false)
  const onScroll = () => {
    if (ticking.current) return
    ticking.current = true
    requestAnimationFrame(() => { ticking.current = false; recompute() })
  }

  useEffect(() => { recompute() }, [offsets, status])

  // Keep the current page in view across zoom changes.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el && status === 'ready') el.scrollTop = offsets[currentRef.current - 1] ?? 0
  }, [colWidth])

  const jump = (page: number) => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: offsets[page - 1] ?? 0 })
  }

  const hasText = pages.some((p) => p.paras.length > 0)
  const [first, last] = win

  return (
    <div style={{ fontFamily: 'system-ui', color: '#1a1a1a', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Toolbar
        fileName={fileName}
        currentPage={currentPage}
        totalPages={pages.length}
        zoom={zoom}
        autoTranslate={autoTranslate}
        onJump={jump}
        onZoom={setZoom}
        onFitWidth={() => setZoom(1)}
        onToggleAuto={setAutoTranslate}
      />

      <div ref={scrollRef} onScroll={onScroll} style={{ flex: 1, overflow: 'auto', background: '#fafafa' }}>
        <main style={{ maxWidth: colWidth * 2 + COL_GAP, margin: '0 auto', padding: status === 'ready' && hasText ? '20px 12px' : '0 20px' }}>
          {status === 'idle' ? <Dropzone onBytes={(b) => load(b)} /> : null}
          {status === 'loading' ? <p style={hint}>Parsing PDF…</p> : null}
          {status === 'error' ? <p style={{ ...hint, color: '#a33' }}>{error}</p> : null}
          {status === 'ready' && !hasText ? <p style={hint}>No translatable text (this may be a scanned / image-only PDF).</p> : null}

          {status === 'ready' && hasText && doc && scheduler ? (
            <div style={{ position: 'relative', height: totalH }}>
              <div style={{ height: offsets[first] ?? 0 }} />
              {pages.slice(first, last + 1).map((page) => (
                <PdfPage
                  key={page.index}
                  doc={doc}
                  page={page}
                  colWidth={colWidth}
                  scheduler={scheduler}
                  currentPage={currentPage}
                  autoTranslate={autoTranslate}
                />
              ))}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  )
}

const hint: React.CSSProperties = { color: '#666', textAlign: 'center', marginTop: 80 }
