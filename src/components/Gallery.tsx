import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { SIZES, srcSetFor } from '../lib/images'
import styles from './Gallery.module.css'

type Props = {
  images: string[]
  /** Used for each image's alt text: "<label>, screenshot 2 of 11" */
  label: string
}

const COPIES = 3 // the screenshots laid out three times; you always sit in the middle copy

/**
 * Full-width strip of screenshots that scrolls left/right and loops, one centred at a time
 * with its neighbours peeking in (like the reference site's project pages).
 *
 * Native scrolling with snap points, so trackpads, touch and shift+wheel just work. The
 * screenshots are laid out three times; whenever scrolling settles in the first or last copy,
 * the strip jumps (instantly, to the identical image) back into the middle copy, so it never
 * reaches an end. The side areas step one image.
 */
export default function Gallery({ images, label }: Props) {
  const trackRef = useRef<HTMLDivElement>(null)
  const indexRef = useRef(0) // which slide is centred, counting every copy
  const n = images.length
  const loops = n > 1

  /** Distance from one slide's centre to the next */
  const stride = useCallback(() => {
    const slide = trackRef.current?.firstElementChild as HTMLElement | null
    if (!slide) return 0
    return slide.offsetWidth + parseFloat(getComputedStyle(slide).marginLeft) * 2
  }, [])

  const jumpTo = useCallback(
    (index: number) => {
      const t = trackRef.current
      const s = stride()
      if (!t || !s) return
      indexRef.current = index
      t.scrollTo({ left: index * s, behavior: 'instant' })
    },
    [stride],
  )

  /** If we've drifted into the first or last copy, move to the same image in the middle one */
  const recentre = useCallback(() => {
    const t = trackRef.current
    const s = stride()
    if (!t || !s || !loops) return
    const i = Math.round(t.scrollLeft / s)
    indexRef.current = i
    if (i < n || i >= 2 * n) jumpTo(n + (((i % n) + n) % n))
  }, [stride, loops, n, jumpTo])

  // Start on the first screenshot of the middle copy, before the first paint
  useLayoutEffect(() => {
    if (loops) jumpTo(n)
  }, [loops, n, jumpTo])

  useEffect(() => {
    const t = trackRef.current
    if (!t || !loops) return
    // Keep the same image centred when the strip changes size
    const ro = new ResizeObserver(() => jumpTo(indexRef.current))
    ro.observe(t)
    // Recentre once scrolling has finished (scrollend where supported, else a short pause)
    let timer = 0
    const onScroll = () => {
      clearTimeout(timer)
      timer = window.setTimeout(recentre, 150)
    }
    const hasScrollEnd = 'onscrollend' in window
    if (hasScrollEnd) t.addEventListener('scrollend', recentre)
    else t.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      ro.disconnect()
      clearTimeout(timer)
      t.removeEventListener('scrollend', recentre)
      t.removeEventListener('scroll', onScroll)
    }
  }, [loops, jumpTo, recentre])

  const step = (dir: -1 | 1) => {
    const t = trackRef.current
    const s = stride()
    if (!t || !s) return
    recentre() // so repeated clicks can't run off the end of the outer copies
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = Math.round(t.scrollLeft / s) + dir
    indexRef.current = target
    t.scrollTo({ left: target * s, behavior: smooth ? 'smooth' : 'instant' })
  }

  if (n === 0) return null

  const slides = loops ? Array.from({ length: COPIES }, () => images).flat() : images

  return (
    <div className={styles.gallery}>
      {/* The strip resolves out of the dot pattern as one piece, like the site's other images.
          (Per image, the loop's silent jump to an identical copy would replay the reveal.) */}
      <div
        ref={trackRef}
        className={styles.track}
        tabIndex={0}
        role="region"
        aria-label={`${label} screenshots`}
        data-reveal="dots"
      >
        {slides.map((src, k) => {
          const i = k % n
          // Only the middle copy is announced; the others are visual duplicates for the loop
          const copy = loops && Math.floor(k / n) !== 1
          return (
            <div key={k} className={styles.slide} aria-hidden={copy || undefined} data-reveal-skip>
              <img
                src={src}
                srcSet={srcSetFor(src)}
                sizes={SIZES.gallery}
                alt={copy ? '' : `${label}, screenshot ${i + 1} of ${n}`}
                loading={i < 2 || i === n - 1 ? 'eager' : 'lazy'}
                draggable={false}
              />
            </div>
          )
        })}
      </div>
      {loops && (
        <>
          <button
            type="button"
            className={`${styles.side} ${styles.prev}`}
            onClick={() => step(-1)}
            aria-label="previous screenshot"
          >
            <span aria-hidden="true">&lt;-</span>
          </button>
          <button
            type="button"
            className={`${styles.side} ${styles.next}`}
            onClick={() => step(1)}
            aria-label="next screenshot"
          >
            <span aria-hidden="true">-&gt;</span>
          </button>
        </>
      )}
    </div>
  )
}
