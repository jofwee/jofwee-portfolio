import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import ScrambleText from './ScrambleText'
import styles from './ArrowLink.module.css'

type Props = {
  /** Internal path ("/about") or external URL ("https://…", "mailto:…"). */
  to: string
  children: ReactNode
  className?: string
}

const isExternal = (to: string) => /^(https?:|mailto:|tel:)/.test(to)

/** Link that shows a "->" arrow, which slides right on hover. */
export default function ArrowLink({ to, children, className = '' }: Props) {
  const content = (
    <>
      <span className={styles.label}>
        {typeof children === 'string' ? <ScrambleText text={children} /> : children}
      </span>
      <span className={styles.arrow} aria-hidden="true">
        -&gt;
      </span>
    </>
  )
  const cls = `${styles.link} ${className}`

  if (isExternal(to)) {
    const newTab = to.startsWith('http')
    return (
      <a href={to} className={cls} {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}>
        {content}
      </a>
    )
  }
  return (
    <Link to={to} className={cls}>
      {content}
    </Link>
  )
}
