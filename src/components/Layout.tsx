import { useEffect, useRef } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import DotField from './DotField'
import Footer from './Footer'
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
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  // Hovering or focusing a link starts loading that page
  useEffect(() => listenForIntent(), [])

  // Text types in and boxes slide in as they scroll into view
  useScrollReveal(mainRef, pathname)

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
      <NavProgress />
      <DotField page={pathname.split('/')[1] || 'home'} />
      <a href="#main" className={styles.skip}>
        skip to content
      </a>

      {!isHome && (
        <header className={styles.header}>
          <Link to="/" className={styles.brand}>
            <Logo size={30} />
            <span>{site.name}</span>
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
        className={isHome ? styles.mainHome : `container ${styles.main}`}
      >
        {/* key restarts the enter animation on every route change */}
        <div key={pathname} className={styles.page}>
          <Outlet />
        </div>
      </main>

      {!isHome && <Footer />}

      <Terminal />
      <ScrollRestoration />
    </>
  )
}
