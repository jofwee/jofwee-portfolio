import { preload } from '../hooks/useAsync'
import { projects } from '../content/projects'
import { getContributions, getGuestbook, getPost, getPosts } from './queries'
import { site } from './site'
import { SIZES, srcSetFor } from './images'
import type { Project } from './types'

// Code-split pages: the same import() is used by React.lazy in App.tsx, so it only downloads once
export const loadProjectDetail = () => import('../pages/ProjectDetail')
export const loadPost = () => import('../pages/Post')

// Images already fetched and decoded (or failed), so hovering a link again costs nothing
const images = new Map<string, Promise<void>>()

/** Downloads and decodes an image, so an <img> with the same src shows at once. Never throws. */
function preloadImage(src: string, sizes: string): Promise<void> {
  let p = images.get(src)
  if (!p) {
    const img = new Image()
    img.decoding = 'async'
    const srcset = srcSetFor(src)
    if (srcset) {
      img.sizes = sizes
      img.srcset = srcset
    }
    img.src = src
    p = img.decode().catch(() => undefined)
    images.set(src, p)
  }
  return p
}

const preloadImages = (srcs: (string | null | undefined)[], sizes: string) =>
  Promise.all([...new Set(srcs.filter((s): s is string => !!s))].map((s) => preloadImage(s, sizes))).then(
    () => undefined,
  )

/** What a project page shows on arrival: the centred screenshot and the two peeking beside it */
function firstScreen(p: Project | undefined): (string | null)[] {
  if (!p) return []
  const all = p.images.length ? p.images : [p.thumbnail]
  return all.length > 1 ? [all[0], all[1], all[all.length - 1]] : all
}

/** Cards in view on arrival (up to two rows of three on a wide screen) */
const FIRST_CARDS = 6

/** Most a navigation waits for preloading before switching anyway (the page then shows its own loading line). */
const MAX_WAIT = 2500

/**
 * Loads what a page needs (its code, its data, and the images it shows on arrival) into the cache.
 * Keys match the useAsync keys the pages use, so they render straight from the cache.
 */
export function preloadPath(pathname: string): Promise<void> {
  const [, section, slug] = pathname.split('/')
  const jobs: Promise<unknown>[] = []

  switch (section) {
    case 'about':
      jobs.push(preload(`contributions:${site.github}`, () => getContributions(site.github)))
      break
    case 'projects':
      if (slug) {
        jobs.push(loadProjectDetail(), preloadImages(firstScreen(projects.find((p) => p.slug === slug)), SIZES.gallery))
      } else {
        jobs.push(preloadImages(projects.slice(0, FIRST_CARDS).map((p) => p.thumbnail), SIZES.card))
      }
      break
    case 'blog':
      if (slug) {
        jobs.push(loadPost(), preload(`post:${slug}`, () => getPost(slug)))
      } else {
        jobs.push(preload('posts', getPosts))
      }
      break
    case 'guestbook':
      jobs.push(preload('guestbook', getGuestbook))
      break
  }

  if (!jobs.length) return Promise.resolve()
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, MAX_WAIT))
  return Promise.race([Promise.allSettled(jobs).then(() => undefined), timeout])
}

/**
 * Starts preloading a page as soon as the visitor shows intent: hovering, focusing
 * or touching a link to it. By the time they click, it's usually ready.
 */
export function listenForIntent() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (conn?.saveData) return () => {} // respect data saver

  const onIntent = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
    if (!a || a.target === '_blank') return
    const url = new URL(a.href, location.href)
    if (url.origin !== location.origin || url.pathname === location.pathname) return
    void preloadPath(url.pathname)
  }

  document.addEventListener('pointerover', onIntent, { passive: true })
  document.addEventListener('focusin', onIntent)
  document.addEventListener('touchstart', onIntent, { passive: true })
  return () => {
    document.removeEventListener('pointerover', onIntent)
    document.removeEventListener('focusin', onIntent)
    document.removeEventListener('touchstart', onIntent)
  }
}
