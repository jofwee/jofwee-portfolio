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
    <h1 className={styles.title} aria-label={count === undefined ? children : `${children} (${count})`}>
      <span aria-hidden="true">
        {shown}
        {!done && <span className={styles.cursor}>_</span>}
        {done && count !== undefined && <span className={styles.count}>[{count}]</span>}
      </span>
    </h1>
  )
}
