import { Link, useParams } from 'react-router-dom'
import Markdown from '../components/Markdown'
import PageTitle from '../components/PageTitle'
import Reactions from '../components/Reactions'
import Status from '../components/Status'
import { useAsync } from '../hooks/useAsync'
import { formatDate, getPost } from '../lib/queries'
import NotFound from './NotFound'
import styles from './Detail.module.css'

/** Drops a leading "# Title" line when it just repeats the post title. */
const withoutDuplicateTitle = (body: string, title: string) => {
  const match = body.match(/^\s*#\s+(.+)\n?/)
  return match && match[1].trim().toLowerCase() === title.trim().toLowerCase() ? body.slice(match[0].length) : body
}

export default function Post() {
  const { slug = '' } = useParams()
  const state = useAsync(`post:${slug}`, () => getPost(slug))

  if (state.status === 'success' && !state.data) return <NotFound />

  return (
    <article>
      <Link to="/blog" className={styles.back}>
        &lt;- /blog
      </Link>

      {state.status === 'loading' && <Status kind="loading" label={`cat ${slug}.md`} />}
      {state.status === 'error' && <Status kind="error" error={state.error} />}
      {state.status === 'success' && state.data && (
        <>
          <PageTitle>{state.data.title}</PageTitle>
          <p className={styles.meta}>
            <time dateTime={state.data.published_at ?? state.data.created_at}>
              {formatDate(state.data.published_at ?? state.data.created_at)}
            </time>{' '}
            · {state.data.reading_minutes} min read
          </p>
          <Markdown>{withoutDuplicateTitle(state.data.body, state.data.title)}</Markdown>
          <Reactions slug={state.data.slug} />
        </>
      )}
    </article>
  )
}
