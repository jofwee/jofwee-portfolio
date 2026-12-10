import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { preloadPath } from '../../lib/preload'
import { site } from '../../lib/site'
import { INTRO_DONE, INTRO_REPLAY, introPlaysOnLoad } from './events'
import styles from './LoadIntro.module.css'

/*
 * Load intro, on every page load:
 *
 *  1. Blank screen; "jofwee" drops in letter by letter in the middle.
 *  2. It flies and shrinks to where the name lives on this page ([data-intro-name]):
 *     the hero on the landing page, the header's top-left everywhere else.
 *     It lands exactly on top of the real text, which takes over invisibly.
 *  3. The cover fades away. On the landing page the rest of the hero text then
 *     rains into place; other pages simply fade in.
 *
 * The real text is hidden with a CSS highlight (color: transparent), starting before the
 * first paint (index.html), so layout never moves and React's DOM is never touched.
 * Any click, key, scroll or resize ends it at once. Replay: `intro` in the terminal.
 */

/* ── Timeline (ms) ─────────────────────────────────────── */
const LETTER_STEP = 45 // between letters dropping in
const LETTER_MS = 340 // one letter's drop (keep in sync with the CSS)
const HOLD = 120 // name sits in the middle
const FLY = 560 // flight to its spot
const FADE = 300 // cover fades (keep in sync with the CSS)
const FONT_WAIT = 500 // most we wait for fonts before starting
const LOAD_WAIT = 2500 // most the name waits in the middle for the page to finish loading

/* ── Rain (landing page only) ──────────────────────────── */
const FALL_MS = 440
const SWEEP_X = 240
const SWEEP_Y = 160
const JITTER = 100
const DROP_MIN = 18
const DROP_MAX = 50
const MAX_CHARS = 2500
const SKIP = '[data-intro-skip], [data-intro-name], .sr-only, dialog, script, style, noscript, canvas, svg'

type Glyph = { ch: string; x: number; baseline: number; font: string; color: string; delay: number; drop: number }

const supported = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined'
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

/** Every visible, on-screen character inside `root`, with its position and style. */
function measure(root: Element, w: number, h: number): { glyphs: Glyph[]; ranges: Range[] } {
  const glyphs: Glyph[] = []
  const ranges: Range[] = []
  const probe = document.createElement('canvas').getContext('2d')!
  const cache = new Map<Element, { font: string; color: string; ascent: number; transform: string } | null>()

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      if (!n.nodeValue?.trim()) return NodeFilter.FILTER_REJECT
      const el = n.parentElement
      return el && !el.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })

  while (walker.nextNode() && glyphs.length < MAX_CHARS) {
    const node = walker.currentNode as Text
    const el = node.parentElement!
    const whole = new Range()
    whole.selectNodeContents(node)
    const box = whole.getBoundingClientRect()
    if (box.bottom < 0 || box.top > h || box.width < 2) continue

    if (!cache.has(el)) {
      const cs = getComputedStyle(el)
      const own = el.getBoundingClientRect()
      if (cs.visibility === 'hidden' || Number(cs.opacity) === 0 || own.width <= 1 || own.height <= 1) {
        cache.set(el, null)
      } else {
        const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        probe.font = font
        cache.set(el, { font, color: cs.color, ascent: probe.measureText('Mg').fontBoundingBoxAscent, transform: cs.textTransform })
      }
    }
    const style = cache.get(el)
    if (!style) continue

    ranges.push(whole)
    const text = node.nodeValue!
    for (let i = 0; i < text.length && glyphs.length < MAX_CHARS; i++) {
      const ch = text[i]
      if (ch.trim() === '') continue
      const r = new Range()
      r.setStart(node, i)
      r.setEnd(node, i + 1)
      const rect = [...r.getClientRects()].find((q) => q.width > 0)
      if (!rect || rect.bottom < 0 || rect.top > h || rect.right < 0 || rect.left > w) continue
      glyphs.push({
        ch: style.transform === 'lowercase' ? ch.toLowerCase() : style.transform === 'uppercase' ? ch.toUpperCase() : ch,
        x: rect.left,
        baseline: rect.top + style.ascent, // the rect is the font's content area
        font: style.font,
        color: style.color,
        delay: (rect.left / w) * SWEEP_X + (rect.top / h) * SWEEP_Y + Math.random() * JITTER,
        drop: DROP_MIN + Math.random() * (DROP_MAX - DROP_MIN),
      })
    }
  }
  return { glyphs, ranges }
}

// ease out with a tiny overshoot, so letters settle rather than stop dead
const landEase = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)

/** Visible element the name should land on, and the text box of its letters. */
function findTarget() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-intro-name]')) {
    const r = new Range()
    r.selectNodeContents(el)
    const rect = r.getBoundingClientRect()
    if (rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight) return { el, rect }
  }
  return null
}

function Intro({ onDone }: { onDone: () => void }) {
  const coverRef = useRef<HTMLDivElement>(null)
  const flyerRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  // Layout effect: runs before the browser paints, so the text is hidden before it's ever seen
  useLayoutEffect(() => {
    const cover = coverRef.current
    const flyer = flyerRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!cover || !flyer || !canvas || !ctx || !supported()) {
      delete document.documentElement.dataset.intro
      doneRef.current()
      return
    }

    const root = document.documentElement
    // Took over from index.html (which hid the text and the scrollbar before the first paint)
    // One marker for the whole intro, from index.html's first paint to the end: it hides the
    // scrollbar (global.css). It's never swapped for another, because Chrome doesn't repaint the
    // scrollbar for that and it showed again. Tell index.html's safety net we've taken over.
    Reflect.set(window, '__introTaken', true)
    if (root.dataset.intro === undefined) root.dataset.intro = ''
    // Hide all text except the flying name itself: everything before it, and everything after it.
    // (Replaces index.html's "hide everything" layer in one step, in this same frame.)
    const before = new Range()
    before.setStart(document.body, 0)
    before.setEndBefore(flyer)
    const after = new Range()
    after.setStartAfter(flyer)
    after.setEnd(document.body, document.body.childNodes.length)
    CSS.highlights.set('intro-hidden', new Highlight(before, after))

    let finished = false
    let raf = 0
    const anims: Animation[] = []
    const finish = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      // Hide the flying name before stopping its flight: a cancelled animation snaps it back
      // to the centre, which showed for one frame before it was removed (the centre blink)
      flyer.style.visibility = 'hidden'
      anims.forEach((a) => a.cancel())
      CSS.highlights.delete('intro-hidden')
      delete root.dataset.intro
      doneRef.current()
    }

    const run = async () => {
      // Everything the page needs (files, fonts, images, and its data, e.g. the projects list),
      // loading in the background while the name animates. The name only flies once it's in.
      const pageLoaded =
        document.readyState === 'complete'
          ? Promise.resolve()
          : new Promise<void>((r) => window.addEventListener('load', () => r(), { once: true }))
      const ready = Promise.race([
        Promise.all([pageLoaded, document.fonts.ready, preloadPath(location.pathname)]),
        wait(LOAD_WAIT),
      ])

      await Promise.race([document.fonts.ready, wait(FONT_WAIT)])
      if (finished) return

      const target = findTarget()
      // The size the canvas is actually shown at (the viewport minus the reserved scrollbar gutter).
      // Drawing at any other width squeezes the rain and the text shifts when the real text takes over.
      const w = canvas.clientWidth
      const h = canvas.clientHeight

      /* 1. Name drops in, centred */
      if (target) {
        const cs = getComputedStyle(target.el)
        const targetSize = parseFloat(cs.fontSize)
        const big = Math.min(w * 0.8 / (site.name.length * 0.62), h * 0.22, 150)
        Object.assign(flyer.style, {
          fontFamily: cs.fontFamily,
          fontWeight: cs.fontWeight,
          color: cs.color,
          letterSpacing: `${parseFloat(cs.letterSpacing) / targetSize || 0}em`,
          fontSize: `${big}px`,
        })
        // centre the letters' text box on screen
        const fr = flyer.getBoundingClientRect()
        const firstLetter = flyer.firstElementChild as HTMLElement
        const lr = new Range()
        lr.selectNodeContents(firstLetter)
        const l = lr.getBoundingClientRect()
        const lb = firstLetter.getBoundingClientRect()
        const offX = firstLetter.offsetLeft + (l.left - lb.left)
        const offY = firstLetter.offsetTop + (l.top - lb.top)
        const textW = fr.width - offX * 2
        const startX = (w - textW) / 2 - offX
        const startY = (h - l.height) / 2 - offY
        flyer.style.transform = `translate(${startX}px, ${startY}px)`
        flyer.dataset.play = ''

        await Promise.all([wait(LETTER_STEP * (site.name.length - 1) + LETTER_MS + HOLD), ready])
        if (finished) return

        /* 2. Fly to its spot */
        const dest = findTarget()?.rect ?? target.rect
        const k = targetSize / big
        // Where the letters' text box sits relative to the flyer's origin, from layout (offsetLeft/Top)
        // so a letter still finishing its drop-in animation can't throw it off
        const first = flyer.firstElementChild as HTMLElement
        const glyph = new Range()
        glyph.selectNodeContents(first)
        const g = glyph.getBoundingClientRect()
        const box = first.getBoundingClientRect()
        const inX = first.offsetLeft + (g.left - box.left)
        const inY = first.offsetTop + (g.top - box.top)
        const fly = flyer.animate(
          [
            { transform: `translate(${startX}px, ${startY}px) scale(1)` },
            { transform: `translate(${dest.left - inX * k}px, ${dest.top - inY * k}px) scale(${k})` },
          ],
          { duration: FLY, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'forwards' },
        )
        anims.push(fly)
        await fly.finished.catch(() => undefined)
        if (finished) return
      }

      await ready
      if (finished) return

      /* 3. The real name takes over; the cover fades; landing page text rains */
      // Swap the hidden-text layer as a whole rather than emptying it: Chrome doesn't always
      // repaint when a highlight is only emptied, which left the real name invisible (the blink).
      const home = location.pathname === '/'
      let glyphs: Glyph[] = []
      if (home) {
        const main = document.querySelector('main') ?? document.body
        const m = measure(main, w, h)
        glyphs = m.glyphs
        CSS.highlights.set('intro-hidden', new Highlight(...m.ranges))
      } else {
        CSS.highlights.delete('intro-hidden')
      }
      cover.dataset.out = ''
      // The flying name stays exactly over the real one until the intro is removed,
      // so even a late repaint can never leave a frame with no name

      if (!glyphs.length) {
        await wait(FADE)
        return finish()
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'left'
      const accent = getComputedStyle(root).getPropertyValue('--accent-1').trim()
      const end = Math.max(...glyphs.map((g) => g.delay)) + FALL_MS
      let t0 = 0
      const frame = (t: number) => {
        if (!t0) t0 = t
        const age = t - t0
        ctx.clearRect(0, 0, w, h)
        let font = ''
        for (const g of glyphs) {
          const p = (age - g.delay) / FALL_MS
          if (p <= 0) continue
          const q = p >= 1 ? 1 : p
          const y = g.baseline - g.drop * (1 - landEase(q))
          if (g.font !== font) ctx.font = font = g.font
          ctx.globalAlpha = Math.min(1, q * 2.2)
          ctx.fillStyle = g.color
          ctx.fillText(g.ch, g.x, y)
          if (q < 1) {
            ctx.globalAlpha = (1 - q) * 0.9 // accent tint while falling
            ctx.fillStyle = accent
            ctx.fillText(g.ch, g.x, y)
          }
        }
        ctx.globalAlpha = 1
        if (age >= end) return finish()
        raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    }
    void run()

    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'resize'] as const
    events.forEach((e) => window.addEventListener(e, finish, { passive: true }))

    return () => {
      events.forEach((e) => window.removeEventListener(e, finish))
      // unmounted mid-way (StrictMode, navigation): put everything back
      finished = true
      cancelAnimationFrame(raf)
      anims.forEach((a) => a.cancel())
      CSS.highlights?.delete('intro-hidden')
      delete root.dataset.intro
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div ref={coverRef} className={styles.cover} aria-hidden="true" />
      <span ref={flyerRef} className={styles.flyer} aria-hidden="true">
        {[...site.name].map((c, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>
            {c}
          </span>
        ))}
      </span>
    </>
  )
}

export default function LoadIntro() {
  const [run, setRun] = useState(() => (introPlaysOnLoad() ? 1 : 0))

  useEffect(() => {
    const replay = () => {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setRun((n) => n + 1)
    }
    window.addEventListener(INTRO_REPLAY, replay)
    return () => window.removeEventListener(INTRO_REPLAY, replay)
  }, [])

  if (!run) return null
  return (
    <Intro
      key={run}
      onDone={() => {
        setRun(0)
        window.dispatchEvent(new Event(INTRO_DONE))
      }}
    />
  )
}
