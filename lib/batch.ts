import type { TranslatableBlock } from './types'

// Identical source text is translated only once.
export const uniqueTexts = (blocks: TranslatableBlock[]): string[] => [
  ...new Set(blocks.map((b) => b.text)),
]
