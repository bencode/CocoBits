import type { PdfPage } from './extract-pdf'

export const PAGE_GAP = 28 // px between page rows
const LABEL_H = 22 // px reserved for the page label above each page

// Estimated row height for a page at the current column width. Uses the canvas
// (left column) height; translation overflow may add a little, absorbed by the gap.
export const estimateHeight = (page: PdfPage, colWidth: number): number =>
  LABEL_H + (colWidth * page.height) / page.width + PAGE_GAP

export const estimateHeights = (pages: PdfPage[], colWidth: number): number[] =>
  pages.map((p) => estimateHeight(p, colWidth))

// Running top offset of each page plus the total height (offsets length = n+1).
export const cumulativeOffsets = (heights: number[]): number[] => {
  const offsets = [0]
  for (const h of heights) offsets.push((offsets.at(-1) ?? 0) + h)
  return offsets
}

// Index range of pages to mount: those intersecting [scrollTop, scrollTop+viewportH],
// expanded by `buffer` pages on each side. offsets has length pages+1.
export const visibleWindow = (
  offsets: number[],
  scrollTop: number,
  viewportH: number,
  buffer: number,
): [number, number] => {
  const n = offsets.length - 1
  if (n <= 0) return [0, -1]
  const top = scrollTop
  const bottom = scrollTop + viewportH
  let first = 0
  while (first < n && (offsets[first + 1] ?? 0) <= top) first++
  let last = first
  while (last < n - 1 && (offsets[last + 1] ?? 0) < bottom) last++
  return [Math.max(0, first - buffer), Math.min(n - 1, last + buffer)]
}
