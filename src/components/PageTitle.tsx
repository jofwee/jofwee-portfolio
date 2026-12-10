import { useEffect } from 'react'
import { useTypewriter } from '../hooks/useTypewriter'
import { site } from '../lib/site'
import styles from './PageTitle.module.css'

type Props = {
  children: string
  /** Optional dim counter, rendered as "title[N]". */
  count?: number
}

/** Page heading that types itself out (first visit per session) and sets the browser tab title. */
export default function PageTitle({ children, count }: Props) {
  const { shown, done } = useTypewriter(children)

  useEffect(() => {
    document.title = `${children} · ${site.name}`
  }, [children])

  return (
    <h1 className={styles.title} data-intro-skip aria-label={count === undefined ? children : `${children} (${count})`}>
      {/* The whole title is laid out from the start, the untyped rest invisible, so typing never
          rewraps the heading and shifts the page below it (it did on phones, for long titles) */}
      <span aria-hidden="true">
        {shown}
        {!done && <span className={styles.cursor}>_</span>}
        {!done && <span className={styles.pending}>{children.slice(shown.length)}</span>}
        {count !== undefined && (
          <span className={done ? styles.count : `${styles.count} ${styles.pending}`}>[{count}]</span>
        )}
      </span>
    </h1>
  )
}
