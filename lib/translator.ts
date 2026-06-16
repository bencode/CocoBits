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

const parseTranslations = (content: string, expected: number): string[] => {
  const parsed: unknown = JSON.parse(stripFence(content))
  if (!Array.isArray(parsed) || parsed.length !== expected) {
    throw new Error('Unexpected model output (length or type mismatch)')
  }
  return parsed.map((x) => String(x))
}

const readError = async (res: Response) => {
  const body = await res.text().catch(() => '')
  return new Error(`API ${res.status}: ${body.slice(0, 200) || res.statusText}`)
}

// Batch translate: given source texts, return same-length translations in order.
export const translateTexts = async (
  texts: string[],
  config: AppConfig,
): Promise<string[]> => {
  if (texts.length === 0) return []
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
  return parseTranslations(content, texts.length)
}
