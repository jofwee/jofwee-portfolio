import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import DotField from './DotField'
import Footer from './Footer'
import LoadIntro from './Intro/LoadIntro'
import { introPlaysOnLoad } from './Intro/events'
import Logo from './Logo'
import Nav from './Nav'
import NavProgress from './NavProgress'
import Terminal from './Terminal/Terminal'
import TerminalHint from './Terminal/TerminalHint'
import { site } from '../lib/site'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { listenForIntent } from '../lib/preload'
import styles from './Layout.module.css'

/** Root layout. The background persists across routes; the top bar is hidden on the home page. */
export default function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  // Like the reference, the projects page spans the window (same edges as the header)
  const isWide = pathname === '/projects'
  // A project's page lays out its own columns, so its screenshot strip can span the window
  const isBleed = /^\/projects\/[^/]+\/?$/.test(pathname)
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)
  // The page the site opened on, while the load intro is its entrance
  const [introPath, setIntroPath] = useState(() => (introPlaysOnLoad() ? pathname : null))
  if (introPath !== null && introPath !== pathname) setIntroPath(null)

  // Hovering or focusing a link starts loading that page
  useEffect(() => listenForIntent(), [])

  // Each page names itself as the canonical address (index.html starts with the home page's)
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!link) return
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/'
    link.href = new URL(path, link.href).href
  }, [pathname])

  // Text types in and boxes rise as they scroll into view. On page switches the on-screen
  // text types in too (the page entrance); the page the site opened on is left to the load intro
  useScrollReveal(mainRef, pathname, pathname !== introPath)

  // After client-side navigation, move focus to the new page so keyboard and
  // screen reader users start at the content instead of the old link.
  // Compares paths (not a "first render" flag) so StrictMode's double effects don't trigger it on load.
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <LoadIntro />
      <NavProgress />
      <DotField page={pathname.split('/')[1] || 'home'} />
      <a href="#main" className={styles.skip}>
        skip to content
      </a>

      {!isHome && (
        <header className={styles.header}>
          <Link to="/" className={styles.brand}>
            <Logo size={30} />
            <span data-intro-name>{site.name}</span>
          </Link>
          <div className={styles.headerRight}>
            <Nav className={styles.nav} />
            <TerminalHint />
          </div>
        </header>
      )}

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className={
          isHome
            ? styles.mainHome
            : isWide
              ? `${styles.main} ${styles.wide}`
              : isBleed
                ? styles.main
                : `container ${styles.main}`
        }
      >
        {/* key gives each page a fresh element, so its entrance (scroll reveal) runs on every switch */}
        <div key={pathname}>
          <Outlet />
        </div>
      </main>

      {!isHome && <Footer />}

      <Terminal />
      <ScrollRestoration />
    </>
  )
}
