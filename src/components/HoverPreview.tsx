import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'
import type { ProjectSummary } from '../lib/types'
import { SIZES, srcSetFor } from '../lib/images'
import styles from './HoverPreview.module.css'

const LERP = 0.18 // 0..1, how quickly the preview catches up with the cursor
const OFFSET_X = 28
const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** Floating thumbnail that trails the cursor while a project is hovered. Mouse only. */
export default function HoverPreview({ project }: { project: ProjectSummary | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  // Keep showing the last project while fading out
  const [shown, setShown] = useState<ProjectSummary | null>(null)
  if (project && project !== shown) setShown(project)

  // Read inside the animation loop without restarting it
  const activeRef = useRef(false)
  useEffect(() => {
    activeRef.current = project !== null
  }, [project])

  useEffect(() => {
    const el = ref.current
    if (!el || !canHover()) return

    const target = { x: -9999, y: -9999 }
    const pos = { x: -9999, y: -9999 }
    let raf = 0

    const place = () => {
      // Flip to the left of the cursor near the right edge
      const w = el.offsetWidth
      const h = el.offsetHeight
      const flip = target.x + OFFSET_X + w > window.innerWidth - 8
      const tx = flip ? target.x - OFFSET_X - w : target.x + OFFSET_X
      const ty = Math.min(Math.max(8, target.y - h / 2), window.innerHeight - h - 8)
      // While hidden, sit right at the cursor so it appears there instead of flying in
      if (reduced || !activeRef.current || pos.x === -9999) {
        pos.x = tx
        pos.y = ty
      } else {
        pos.x += (tx - pos.x) * LERP
        pos.y += (ty - pos.y) * LERP
      }
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
      raf = requestAnimationFrame(place)
    }

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX
      target.y = e.clientY
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    raf = requestAnimationFrame(place)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [reduced])

  return (
    <div ref={ref} className={`${styles.preview} ${project ? styles.visible : ''}`} aria-hidden="true">
      {shown &&
        (shown.thumbnail ? (
          <img src={shown.thumbnail} srcSet={srcSetFor(shown.thumbnail)} sizes={SIZES.preview} alt="" />
        ) : (
          <span className={styles.placeholder}>{shown.title}</span>
        ))}
    </div>
  )
}
