import type { TranslatableBlock } from './types'

// Identical source text is translated only once.
export const uniqueTexts = (blocks: TranslatableBlock[]): string[] => [
  ...new Set(blocks.map((b) => b.text)),
]

// Split into fixed-size batches; one batch is one API request.
export const chunk = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

// Map with a concurrency limit, preserving input order in the results.
export const mapLimit = async <T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
  const results = new Array<R>(items.length)
  let cursor = 0
  const worker = async () => {
    while (cursor < items.length) {
      const i = cursor++
      results[i] = await fn(items[i]!, i)
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker)
  await Promise.all(workers)
  return results
}
