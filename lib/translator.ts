import type { AppConfig } from './config'

type ChatMessage = { role: 'system' | 'user'; content: string }

// Ask the model to translate each item and return a same-order JSON array, so a
// single request covers many segments and keeps the API call count low.
const buildMessages = (texts: string[], targetLang: string): ChatMessage[] => [
  {
    role: 'system',
    content:
      `You are a translation engine. Translate each string of the input JSON array into ${targetLang}. ` +
      'Return ONLY a JSON array of strings with the SAME length and SAME order. ' +
      'Translate naturally, preserve meaning, keep inline formatting. ' +
      'Do not merge, split, add, or drop items. Output translations only, no notes.',
  },
  { role: 'user', content: JSON.stringify(texts) },
]

// Strip a possible ```json code fence.
const stripFence = (raw: string) =>
  raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()

// Parse the model output into exactly `expected` strings, or null if it drifted
// (wrong length / not an array / invalid JSON) so the caller can recover.
const tryParse = (content: string, expected: number): string[] | null => {
  try {
    const parsed: unknown = JSON.parse(stripFence(content))
    if (!Array.isArray(parsed) || parsed.length !== expected) return null
    return parsed.map((x) => String(x))
  } catch {
    return null
  }
}

const readError = async (res: Response) => {
  const body = await res.text().catch(() => '')
  return new Error(`API ${res.status}: ${body.slice(0, 200) || res.statusText}`)
}

// One round-trip to the model; returns the raw content string. Throws only on
// transport/auth errors (which are fatal and should bubble up).
const callModel = async (texts: string[], config: AppConfig): Promise<string> => {
  const url = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      messages: buildMessages(texts, config.targetLang),
    }),
  })
  if (!res.ok) throw await readError(res)
  const data = await res.json()
  const content: unknown = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string') throw new Error('API response has no translation content')
  return content
}

// Batch translate, self-healing on format drift: if the model returns the wrong
// number of items, bisect and retry each half; a single item that still fails
// falls back to its source text. Output length always matches the input, so one
// flaky batch never aborts the whole page — only transport errors bubble up.
export const translateTexts = async (
  texts: string[],
  config: AppConfig,
): Promise<string[]> => {
  if (texts.length === 0) return []
  const parsed = tryParse(await callModel(texts, config), texts.length)
  if (parsed) return parsed
  if (texts.length === 1) return [texts[0] ?? '']
  const mid = Math.floor(texts.length / 2)
  const [head, tail] = await Promise.all([
    translateTexts(texts.slice(0, mid), config),
    translateTexts(texts.slice(mid), config),
  ])
  return [...head, ...tail]
}
