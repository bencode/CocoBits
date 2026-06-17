// Surface-agnostic translation scheduler: a global concurrency-bounded, priority,
// text-deduping, batching pump that streams each text's result via callback. The
// actual translate transport is injected, so any surface (PDF now, web later) can
// share this primitive while keeping its own discovery/rendering.

export type Translate = (texts: string[]) => Promise<string[]>

type Waiter = { onResult: (t: string) => void; onError?: () => void }

export type Scheduler = {
  submit: (text: string, priority: number, onResult: (t: string) => void, onError?: () => void) => void
}

type Options = { concurrency: number; batchSize: number; translate: Translate }

export const createScheduler = ({ concurrency, batchSize, translate }: Options): Scheduler => {
  const cache = new Map<string, string>() // completed translations, by source text
  const waiters = new Map<string, Waiter[]>() // pending/in-flight subscribers per text
  const priority = new Map<string, number>() // highest requested priority per pending text
  const pending = new Set<string>() // texts queued but not yet sent
  const sending = new Set<string>() // texts in an in-flight request (don't re-send)
  let inflight = 0 // concurrent in-flight requests

  const fire = (text: string, pick: (w: Waiter) => void) => {
    waiters.get(text)?.forEach(pick)
    waiters.delete(text)
  }

  // Highest-priority `batchSize` pending texts.
  const takeBatch = (): string[] =>
    [...pending]
      .sort((a, b) => (priority.get(b) ?? 0) - (priority.get(a) ?? 0))
      .slice(0, batchSize)

  const pump = () => {
    while (inflight < concurrency && pending.size > 0) {
      const batch = takeBatch()
      batch.forEach((t) => { pending.delete(t); priority.delete(t); sending.add(t) })
      inflight += 1
      translate(batch)
        .then((out) => batch.forEach((t, i) => {
          const translation = out[i] ?? t
          cache.set(t, translation)
          fire(t, (w) => w.onResult(translation))
        }))
        .catch(() => batch.forEach((t) => fire(t, (w) => w.onError?.())))
        .finally(() => { inflight -= 1; batch.forEach((t) => sending.delete(t)); pump() })
    }
  }

  const submit = (text: string, prio: number, onResult: (t: string) => void, onError?: () => void) => {
    const hit = cache.get(text)
    if (hit !== undefined) return onResult(hit)
    const list = waiters.get(text) ?? []
    list.push({ onResult, onError })
    waiters.set(text, list)
    if (!sending.has(text)) {
      pending.add(text) // queue it; a re-submit while in-flight just adds a waiter
      priority.set(text, Math.max(priority.get(text) ?? -Infinity, prio))
    }
    pump()
  }

  return { submit }
}
