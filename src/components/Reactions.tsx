import { useEffect, useState } from 'react'
import { getReactions, react } from '../lib/queries'
import styles from './Reactions.module.css'

const storageKey = (slug: string) => `reacted:${slug}`

const hasReacted = (slug: string) => {
  try {
    return localStorage.getItem(storageKey(slug)) === '1'
  } catch {
    return false
  }
}

/** "✦ 12" under a blog post. One reaction per browser. Hidden if reactions aren't set up. */
export default function Reactions({ slug }: { slug: string }) {
  const [count, setCount] = useState<number | null>(null)
  const [reacted, setReacted] = useState(() => hasReacted(slug))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    getReactions(slug).then(
      (n) => alive && setCount(n),
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [slug])

  if (failed || count === null) return null

  const onClick = async () => {
    if (reacted) return
    setReacted(true)
    setCount((c) => (c ?? 0) + 1) // optimistic
    try {
      localStorage.setItem(storageKey(slug), '1')
    } catch {
      // storage blocked: they could react again after a reload; fine
    }
    try {
      setCount(await react(slug))
    } catch {
      setCount((c) => (c ?? 1) - 1)
      setReacted(false)
    }
  }

  return (
    <button
      type="button"
      className={styles.button}
      onClick={onClick}
      aria-pressed={reacted}
      aria-label={reacted ? `you liked this post (${count} total)` : `like this post (${count} so far)`}
    >
      <span className={styles.star} aria-hidden="true">
        ✦
      </span>{' '}
      {count}
    </button>
  )
}
