import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'

const GLYPHS = '!<>-_\\/[]{}=+*^?#0123456789abcdefghijklmnopqrstuvwxyz'
const DURATION = 320 // ms

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]

/**
 * Text that scrambles briefly, then settles left to right, when its parent
 * (usually a link) is hovered or focused. Screen readers only ever get the real text.
 */
export default function ScrambleText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(text)

  useEffect(() => {
    const el = ref.current
    const trigger = el?.closest('a, button') ?? el?.parentElement
    if (!trigger || reduced) return

    let raf = 0
    const run = () => {
      cancelAnimationFrame(raf)
      const start = performance.now()
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / DURATION)
        const settled = Math.floor(progress * text.length)
        setDisplay(
          [...text].map((ch, i) => (i < settled || ch === ' ' || ch === '/' ? ch : randomGlyph())).join(''),
        )
        if (progress < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }

    trigger.addEventListener('pointerenter', run)
    trigger.addEventListener('focus', run)
    return () => {
      cancelAnimationFrame(raf)
      trigger.removeEventListener('pointerenter', run)
      trigger.removeEventListener('focus', run)
      setDisplay(text)
    }
  }, [text, reduced])

  return (
    <>
      <span ref={ref} aria-hidden="true">
        {display}
      </span>
      <span className="sr-only">{text}</span>
    </>
  )
}
