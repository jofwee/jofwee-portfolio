import { useEffect, useState } from 'react'
import { useReducedMotion } from './useReducedMotion'

const KEY = 'typed-titles'

const seen = (): Set<string> => {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

const markSeen = (text: string) => {
  try {
    const s = seen()
    s.add(text)
    sessionStorage.setItem(KEY, JSON.stringify([...s]))
  } catch {
    // storage blocked: titles just type again next time
  }
}

/**
 * Types `text` out one character at a time, the first time it's shown in this browser session.
 * Returns the visible part and whether it's finished. Instant with reduced motion.
 */
export function useTypewriter(text: string, msPerChar = 45) {
  const reduced = useReducedMotion()
  const [state, setState] = useState(() => ({ text, count: seen().has(text) ? text.length : 0 }))

  // A different text (e.g. a detail page finishing loading) starts over
  let { count } = state
  if (state.text !== text) {
    count = seen().has(text) ? text.length : 0
    setState({ text, count })
  }
  if (reduced) count = text.length

  useEffect(() => {
    if (count >= text.length) {
      markSeen(text)
      return
    }
    const id = window.setTimeout(() => setState({ text, count: count + 1 }), msPerChar)
    return () => window.clearTimeout(id)
  }, [count, text, msPerChar])

  return { shown: text.slice(0, count), done: count >= text.length }
}
