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
// Files in /public (e.g. the résumé PDF) aren't pages: the router would show its 404 for them
const isFile = (to: string) => /^\/[^?#]*\.[a-z0-9]+$/i.test(to)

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

  if (isExternal(to) || isFile(to)) {
    const newTab = to.startsWith('http') || isFile(to)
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
