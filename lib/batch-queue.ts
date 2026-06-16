export type BatchQueue<T> = { push: (item: T) => void; clear: () => void }

type Options<T> = {
  size: number // flush once the buffer reaches this many items
  concurrency: number // max parallel onFlush calls
  delay: number // ms of quiet before flushing a partial buffer
  onFlush: (batch: T[]) => Promise<void>
  onDrain?: () => void // buffer empty and nothing in flight
}

// Streaming batcher: items arrive one at a time (e.g. as blocks scroll into
// view); they are grouped into batches and flushed with a concurrency cap.
export const createBatchQueue = <T>(opts: Options<T>): BatchQueue<T> => {
  const buffer: T[] = []
  let inFlight = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const pump = () => {
    timer = undefined
    while (buffer.length > 0 && inFlight < opts.concurrency) {
      const batch = buffer.splice(0, opts.size)
      inFlight += 1
      void opts.onFlush(batch).finally(() => {
        inFlight -= 1
        if (buffer.length > 0) pump()
        else if (inFlight === 0) opts.onDrain?.()
      })
    }
  }

  const push = (item: T) => {
    buffer.push(item)
    if (timer !== undefined) clearTimeout(timer)
    if (buffer.length >= opts.size) pump()
    else timer = setTimeout(pump, opts.delay)
  }

  const clear = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    buffer.length = 0
  }

  return { push, clear }
}
