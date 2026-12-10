import { preload } from '../hooks/useAsync'
import { getContributions, getGuestbook, getPost, getPosts, getProject, getProjects } from './queries'
import { site } from './site'

// Code-split pages: the same import() is used by React.lazy in App.tsx, so it only downloads once
export const loadProjectDetail = () => import('../pages/ProjectDetail')
export const loadPost = () => import('../pages/Post')

/** Most a navigation waits for preloading before switching anyway (the page then shows its own loading line). */
const MAX_WAIT = 2500

/**
 * Loads what a page needs (its code and its data) into the cache.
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
        jobs.push(loadProjectDetail(), preload(`project:${slug}`, () => getProject(slug)))
      } else {
        jobs.push(preload('projects', getProjects))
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
