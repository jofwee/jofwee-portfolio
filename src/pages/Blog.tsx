import { Link } from 'react-router-dom'
import PageTitle from '../components/PageTitle'
import Status from '../components/Status'
import { useAsync } from '../hooks/useAsync'
import { formatDate, getPosts } from '../lib/queries'
import styles from './Blog.module.css'

export default function Blog() {
  const state = useAsync('posts', getPosts)

  return (
    <>
      <PageTitle count={state.status === 'success' ? state.data.length : undefined}>blog</PageTitle>

      {state.status === 'loading' && <Status kind="loading" label="ls ./blog" />}
      {state.status === 'error' && <Status kind="error" error={state.error} />}
      {state.status === 'success' &&
        (state.data.length === 0 ? (
          <Status kind="empty" label="no posts yet" />
        ) : (
          <ul className={styles.list}>
            {state.data.map((p) => (
              <li key={p.id}>
                <Link to={`/blog/${p.slug}`} className={styles.row}>
                  <time className={styles.date} dateTime={p.published_at ?? p.created_at}>
                    {formatDate(p.published_at ?? p.created_at)}
                  </time>
                  <span className={styles.main}>
                    <span className={styles.title}>
                      {p.title}
                      <span className={styles.arrow} aria-hidden="true">
                        -&gt;
                      </span>
                    </span>
                    {p.summary && <span className={styles.summary}>{p.summary}</span>}
                  </span>
                  <span className={styles.time}>{p.reading_minutes} min</span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </>
  )
}
