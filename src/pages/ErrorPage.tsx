import { useEffect } from 'react'
import { useRouteError } from 'react-router-dom'
import styles from './ErrorPage.module.css'

// After a new deploy, a tab that was already open asks for old file names that no longer exist.
const isStaleChunk = (message: string) =>
  /dynamically imported module|importing a module script failed|failed to fetch/i.test(message)

/** Shown when a page crashes or fails to load, instead of a blank screen. */
export default function ErrorPage() {
  const error = useRouteError()
  const message = error instanceof Error ? error.message : String(error ?? 'unknown error')
  const stale = isStaleChunk(message)

  useEffect(() => {
    document.title = 'error · jofwee'
    console.error(error)
  }, [error])

  return (
    <div className={`container ${styles.wrap}`} role="alert">
      <h1 className={styles.title}>{stale ? 'update available' : 'something broke'}</h1>
      <pre className={styles.term}>
        <span className={styles.error}>error:</span>{' '}
        {stale ? 'this page was updated since you opened the site.' : message}
      </pre>
      <p className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => window.location.reload()}>
          reload -&gt;
        </button>
        {/* plain <a>: a full page load also recovers from a broken app state */}
        <a href="/" className={styles.home}>
          /home
        </a>
      </p>
    </div>
  )
}
