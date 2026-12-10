import { useEffect, useRef } from 'react'
import { createNoise3D } from 'simplex-noise'
import { site } from '../lib/site'
import { MATRIX_EVENT } from './dotfieldEvents'
import styles from './DotField.module.css'

/* ── Tuning knobs ─────────────────────────────────────────── */
const GAP = 14 // px between dots
const DOT = 1.5 // dot size in px
const SCALE = 0.004 // noise zoom (smaller = bigger blobs)
const SPEED = 0.00008 // noise drift per ms
const CONTRAST = 3 // higher = sparser highlights
const LEVELS = 24 // alpha levels; dots are batched per level to keep draw calls low

const GLOW_RADIUS = 150 // cursor glow
const GLOW_STRENGTH = 0.5
const MAGNET_RADIUS = 120 // dots near the cursor lean away from it
const MAGNET_PUSH = 9 // max px

const RIPPLE_SPEED = 0.55 // px per ms
const RIPPLE_WIDTH = 36
const RIPPLE_LIFE = 1500
const RIPPLE_STRENGTH = 0.85
const MAX_RIPPLES = 6

const TINT_EASE = 0.05 // how fast the colour moves to a new page's tint (per frame)

const INTRO_KEY = 'dots-intro-shown'
const INTRO_IN = 700 // ms: name fades in
const INTRO_HOLD = 1800 // ms: fully visible until
const INTRO_OUT = 3200 // ms: gone by
const INTRO_STRENGTH = 0.9

const MATRIX_MS = 10_000
const MATRIX_FALL = 0.3 // px per ms
const MATRIX_COLOR: RGB = [61, 220, 132]

type RGB = [number, number, number]
type Ripple = { x: number; y: number; start: number }

/* Normalises any CSS colour (hex, rgb(), named) to RGB using a canvas */
const probe = document.createElement('canvas').getContext('2d')!
function toRGB(css: string, fallback: RGB): RGB {
  probe.fillStyle = '#000'
  probe.fillStyle = css
  const v = probe.fillStyle
  if (v.startsWith('#') && v.length === 7) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as RGB
  const m = v.match(/\d+(\.\d+)?/g)
  return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : fallback
}

type Props = {
  /** First path segment ("projects") or "home"; picks the dot tint. */
  page: string
}

export default function DotField({ page }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pageRef = useRef(page)
  const retint = useRef<() => void>(() => {})
  const introDecision = useRef<boolean | null>(null)

  useEffect(() => {
    pageRef.current = page
    retint.current()
  }, [page])

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const noise = createNoise3D()
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
    const mouse = { x: -9999, y: -9999 }
    const buckets: number[][] = Array.from({ length: LEVELS }, () => [])
    let ripples: Ripple[] = []
    let w = 0
    let h = 0
    let cols = 0
    let raf = 0
    let matrixUntil = 0
    let columnSpeed = new Float32Array(0)

    // Colour: current eases toward target
    let color: RGB = [154, 165, 189]
    let target: RGB = color

    // Name intro (home page, once per session)
    let introMask: Float32Array | null = null
    let introStart = 0
    // Decided once per mount (a ref survives StrictMode's double effect run)
    if (introDecision.current === null) {
      try {
        introDecision.current =
          pageRef.current === 'home' && !motionQuery.matches && !sessionStorage.getItem(INTRO_KEY)
        if (introDecision.current) sessionStorage.setItem(INTRO_KEY, '1')
      } catch {
        introDecision.current = false
      }
    }
    const introWanted = introDecision.current

    const readTarget = () => {
      const s = getComputedStyle(document.documentElement)
      const dot = toRGB(s.getPropertyValue('--dot').trim(), color)
      const tint = s.getPropertyValue(`--tint-${pageRef.current}`).trim()
      target = tint ? toRGB(tint, dot) : dot
    }

    const buildIntroMask = () => {
      if (!introWanted) return
      const off = document.createElement('canvas')
      off.width = w
      off.height = h
      const o = off.getContext('2d')!
      const text = site.name
      const size = Math.min((w * 0.82) / (text.length * 0.62), h * 0.32)
      o.font = `700 ${size}px "Space Mono", monospace`
      o.textAlign = 'center'
      o.textBaseline = 'middle'
      o.fillText(text, w / 2, h / 2)
      const data = o.getImageData(0, 0, w, h).data
      introMask = new Float32Array(cols * Math.ceil(h / GAP))
      let idx = 0
      for (let y = GAP / 2; y < h; y += GAP) {
        for (let x = GAP / 2; x < w; x += GAP, idx++) {
          introMask[idx] = data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] / 255
        }
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      cols = Math.ceil((w - GAP / 2) / GAP)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      columnSpeed = Float32Array.from({ length: cols }, () => 0.6 + Math.random() * 0.9)
      if (introMask) buildIntroMask()
    }

    const introEnvelope = (t: number) => {
      if (!introMask) return 0
      if (!introStart) introStart = t
      const age = t - introStart
      if (age < INTRO_IN) return age / INTRO_IN
      if (age < INTRO_HOLD) return 1
      if (age < INTRO_OUT) return 1 - (age - INTRO_HOLD) / (INTRO_OUT - INTRO_HOLD)
      introMask = null // done: free it
      return 0
    }

    const draw = (t: number) => {
      const animated = !motionQuery.matches
      const matrix = animated && t < matrixUntil
      for (const b of buckets) b.length = 0

      // Colour
      if (animated) {
        color = color.map((c, i) => c + (target[i] - c) * TINT_EASE) as RGB
      } else {
        color = target
      }

      // Ripples
      ripples = ripples.filter((r) => t - r.start < RIPPLE_LIFE)
      const rings = ripples.map((r) => {
        const age = Math.max(0, t - r.start)
        return { x: r.x, y: r.y, radius: age * RIPPLE_SPEED, fade: 1 - age / RIPPLE_LIFE }
      })

      const intro = animated ? introEnvelope(t) : 0
      const mask = introMask

      let idx = 0
      for (let y = GAP / 2; y < h; y += GAP) {
        let col = 0
        for (let x = GAP / 2; x < w; x += GAP, idx++, col++) {
          // Matrix mode: noise scrolls downward at a per-column speed
          const sy = matrix ? y - t * MATRIX_FALL * columnSpeed[col] : y
          let a = (noise(x * SCALE, sy * SCALE * (matrix ? 3 : 1), t * SPEED) + 1) / 2
          a = Math.pow(a, matrix ? 2 : CONTRAST)

          let px = x
          let py = y
          if (animated) {
            const dx = x - mouse.x
            const dy = y - mouse.y
            const d = Math.hypot(dx, dy)
            if (d < GLOW_RADIUS) a += (1 - d / GLOW_RADIUS) * GLOW_STRENGTH
            if (d < MAGNET_RADIUS && d > 0) {
              const push = (1 - d / MAGNET_RADIUS) ** 2 * MAGNET_PUSH
              px += (dx / d) * push
              py += (dy / d) * push
            }
            for (const ring of rings) {
              const band = 1 - Math.abs(Math.hypot(x - ring.x, y - ring.y) - ring.radius) / RIPPLE_WIDTH
              if (band > 0) a += band * ring.fade * RIPPLE_STRENGTH
            }
            if (mask && intro > 0) a += mask[idx] * intro * INTRO_STRENGTH
          }

          const level = Math.min(LEVELS - 1, Math.floor(a * LEVELS))
          if (level > 0) buckets[level].push(px, py)
        }
      }

      ctx.clearRect(0, 0, w, h)
      const [r, g, b] = matrix ? MATRIX_COLOR : color
      ctx.fillStyle = `rgb(${r | 0} ${g | 0} ${b | 0})`
      for (let i = 1; i < LEVELS; i++) {
        const pts = buckets[i]
        if (!pts.length) continue
        ctx.globalAlpha = i / (LEVELS - 1)
        for (let j = 0; j < pts.length; j += 2) {
          ctx.fillRect(pts[j], pts[j + 1], DOT, DOT)
        }
      }
      ctx.globalAlpha = 1
    }

    const loop = (t: number) => {
      draw(t)
      raf = requestAnimationFrame(loop)
    }

    const start = () => {
      cancelAnimationFrame(raf)
      if (motionQuery.matches) draw(0) // one static frame
      else raf = requestAnimationFrame(loop)
    }

    // Page or theme changed: new target colour (redraw now when static)
    retint.current = () => {
      readTarget()
      if (motionQuery.matches) draw(0)
    }
    const themeObserver = new MutationObserver(() => retint.current())
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const onResize = () => {
      resize()
      if (motionQuery.matches) draw(0)
    }
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }
    const onLeave = () => {
      mouse.x = mouse.y = -9999
    }
    const onDown = (e: PointerEvent) => {
      if (motionQuery.matches || !e.isPrimary) return
      ripples.push({ x: e.clientX, y: e.clientY, start: performance.now() }) // same clock as rAF's t
      if (ripples.length > MAX_RIPPLES) ripples.shift()
    }
    const onMatrix = () => {
      if (!motionQuery.matches) matrixUntil = performance.now() + MATRIX_MS
    }
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf)
      else start()
    }

    readTarget()
    color = target
    resize()
    start()

    // Build the name mask once the font is ready, so the letters have the right shape
    if (introWanted) {
      document.fonts
        .load('700 100px "Space Mono"')
        .catch(() => undefined)
        .then(() => buildIntroMask())
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener(MATRIX_EVENT, onMatrix)
    document.documentElement.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)
    motionQuery.addEventListener('change', start)

    return () => {
      cancelAnimationFrame(raf)
      themeObserver.disconnect()
      retint.current = () => {}
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener(MATRIX_EVENT, onMatrix)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      motionQuery.removeEventListener('change', start)
    }
  }, [])

  return <canvas ref={ref} className={styles.canvas} aria-hidden="true" />
}
