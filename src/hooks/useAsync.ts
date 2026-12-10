import { useEffect, useState } from 'react'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error }

// Results kept for the session, so going back to a page shows it instantly.
const cache = new Map<string, unknown>()
// Requests still on their way, shared so a preload and the page never fetch twice
const inflight = new Map<string, Promise<unknown>>()

function request<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const pending = inflight.get(key)
  if (pending) return pending as Promise<T>
  const p = fn().then(
    (data) => {
      cache.set(key, data)
      inflight.delete(key)
      return data
    },
    (error: unknown) => {
      inflight.delete(key) // not cached: the page tries again and shows the error
      throw error
    },
  )
  inflight.set(key, p)
  return p
}

/** The data for `key`: from the cache, the request already on its way, or a new one. */
export function load<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (cache.has(key)) return Promise.resolve(cache.get(key) as T)
  return request(key, fn)
}

/** Starts loading `key` ahead of time (see lib/preload.ts). Never throws. */
export function preload<T>(key: string, fn: () => Promise<T>): Promise<void> {
  if (cache.has(key)) return Promise.resolve()
  return request(key, fn).then(
    () => undefined,
    () => undefined,
  )
}

/**
 * Runs `fn` once per `key` and tracks its result.
 * Cached results show immediately; a new key starts a new request.
 */
export function useAsync<T>(key: string, fn: () => Promise<T>): AsyncState<T> {
  const [result, setResult] = useState<{ key: string; state: AsyncState<T> } | null>(null)

  useEffect(() => {
    let alive = true
    // Always subscribe, even if the data is already cached: it may have landed between this
    // render (which showed "loading") and this effect, and the page has to re-render with it.
    // (Skipping cached keys here left pages stuck on their loading line after a refresh.)
    load(key, fn).then(
      (data) => {
        if (!alive) return
        // Keep the same object if this result is already set, so React can skip the update
        setResult((prev) =>
          prev?.key === key && prev.state.status === 'success' ? prev : { key, state: { status: 'success', data } },
        )
      },
      (error: unknown) => {
        const err = error instanceof Error ? error : new Error(String((error as { message?: string })?.message ?? error))
        if (alive) setResult({ key, state: { status: 'error', error: err } })
      },
    )
    return () => {
      alive = false
    }
    // fn is recreated every render; key identifies the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (cache.has(key)) return { status: 'success', data: cache.get(key) as T }
  if (result?.key === key) return result.state
  return { status: 'loading' }
}
