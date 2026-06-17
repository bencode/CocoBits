import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'

// Same-origin (extension-packaged) worker; Vite rewrites this to a built asset
// URL, sidestepping the MV3 ban on loading workers from a CDN.
GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href

// A paragraph plus its vertical anchor on the page (0 = top, 1 = bottom), so the
// right column can place each translation next to its source paragraph.
export type Para = { text: string; topFrac: number }
export type PdfPage = { index: number; width: number; height: number; paras: Para[] }
export type LoadedPdf = { doc: PDFDocumentProxy; pages: PdfPage[] }

type Item = { x: number; y: number; height: number; str: string }
type Group = { y: number; height: number; items: Item[] }
type Line = { y: number; height: number; text: string }
type Block = { yTop: number; text: string }

const Y_TOLERANCE = 0.5 // fraction of glyph height: items within this share a line
const PARA_GAP = 1.6 // line gap (× line height) above which a new paragraph starts

// Fetch PDF bytes by URL. Extension pages with host_permissions read cross-origin
// without CORS, so arxiv and most public PDFs work without downloading first.
export const fetchPdfBytes = async (url: string): Promise<ArrayBuffer> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch PDF (${res.status})`)
  return res.arrayBuffer()
}

// Merge x-ordered items into one line string, inserting a space across visible gaps.
const joinLine = (items: Item[]): string => {
  let text = ''
  let prevEnd = -Infinity
  for (const it of [...items].sort((a, b) => a.x - b.x)) {
    if (text && it.x - prevEnd > it.height * 0.25 && !text.endsWith(' ')) text += ' '
    text += it.str
    prevEnd = it.x + it.height // height ≈ em; a rough advance estimate is enough here
  }
  return text.replace(/\s+/g, ' ').trim()
}

// Cluster items into lines by y (PDF y grows upward, so sort descending).
const toLines = (items: Item[]): Line[] => {
  const groups: Group[] = []
  for (const it of [...items].sort((a, b) => b.y - a.y)) {
    const g = groups.at(-1)
    if (g && Math.abs(g.y - it.y) <= it.height * Y_TOLERANCE) g.items.push(it)
    else groups.push({ y: it.y, height: it.height, items: [it] })
  }
  return groups
    .map((g) => ({ y: g.y, height: g.height, text: joinLine(g.items) }))
    .filter((l) => l.text.length > 0)
}

// Merge lines into paragraphs on vertical gaps; keep each paragraph's top y.
const toBlocks = (lines: Line[]): Block[] => {
  const blocks: Block[] = []
  let buf = ''
  let top = 0
  let prevY: number | null = null
  for (const line of lines) {
    if (prevY !== null && prevY - line.y > line.height * PARA_GAP && buf) {
      blocks.push({ yTop: top, text: buf })
      buf = ''
    }
    if (!buf) {
      buf = line.text
      top = line.y
    } else if (buf.endsWith('-')) buf = buf.slice(0, -1) + line.text
    else buf += ' ' + line.text
    prevY = line.y
  }
  if (buf) blocks.push({ yTop: top, text: buf })
  return blocks
}

// Load a PDF and extract per-page paragraphs with vertical anchors. Pages with no
// text layer (scanned/image PDFs) come back with an empty paragraph list.
export const loadPdf = async (bytes: ArrayBuffer): Promise<LoadedPdf> => {
  const doc = await getDocument({ data: new Uint8Array(bytes) }).promise
  const pages: PdfPage[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = page.view // MediaBox in user units
    const width = x1 - x0
    const height = y1 - y0
    const content = await page.getTextContent()
    const items: Item[] = []
    for (const it of content.items) {
      if (!('str' in it) || it.str.trim().length === 0) continue
      items.push({ x: it.transform[4] ?? 0, y: it.transform[5] ?? 0, height: it.height || 10, str: it.str })
    }
    const paras = toBlocks(toLines(items)).map((b) => ({
      text: b.text,
      topFrac: Math.min(1, Math.max(0, (y1 - b.yTop) / height)),
    }))
    pages.push({ index: i, width, height, paras })
  }
  return { doc, pages }
}
