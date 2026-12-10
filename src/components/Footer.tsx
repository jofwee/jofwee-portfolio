import { useEffect, useState } from 'react'
import { THEMES, useTheme } from '../hooks/useTheme'
import { site } from '../lib/site'
import VisitorCount from './VisitorCount'
import styles from './Footer.module.css'

const YEAR = new Date().getFullYear()

const clock = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: site.timeZone,
})

/** Your local time, updated every 20s. */
function LocalTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000)
    return () => window.clearInterval(id)
  }, [])
  return <time dateTime={now.toISOString()}>{clock.format(now).toLowerCase()}</time>
}

export default function Footer() {
  const [theme, setTheme] = useTheme()

  return (
    <footer className={`container ${styles.footer}`}>
      <p className={styles.status}>
        <span>
          <LocalTime /> in {site.location}
        </span>
        {site.status && (
          <span>
            <span className={styles.dim}>currently:</span> {site.status}
          </span>
        )}
      </p>

      <div className={styles.row}>
        <span>
          © {YEAR} {site.name} · built with vite + react
          <VisitorCount />
        </span>

        <span className={styles.themes} role="group" aria-label="theme">
          <span className={styles.dim}>theme:</span>
          {THEMES.map((t) => (
            <button
              key={t}
              type="button"
              className={styles.theme}
              aria-pressed={theme === t}
              onClick={() => setTheme(t)}
            >
              {t}
            </button>
          ))}
        </span>
      </div>
    </footer>
  )
}
