import { Link, useParams } from 'react-router-dom'
import ArrowLink from '../components/ArrowLink'
import Markdown from '../components/Markdown'
import PageTitle from '../components/PageTitle'
import Status from '../components/Status'
import { useAsync } from '../hooks/useAsync'
import { getProject } from '../lib/queries'
import NotFound from './NotFound'
import styles from './Detail.module.css'

export default function ProjectDetail() {
  const { slug = '' } = useParams()
  const state = useAsync(`project:${slug}`, () => getProject(slug))

  if (state.status === 'success' && !state.data) return <NotFound />

  return (
    <article>
      <Link to="/projects" className={styles.back}>
        &lt;- /projects
      </Link>

      {state.status === 'loading' && <Status kind="loading" label={`cat ${slug}`} />}
      {state.status === 'error' && <Status kind="error" error={state.error} />}
      {state.status === 'success' && state.data && (
        <>
          <PageTitle>{state.data.title}</PageTitle>
          <p className={styles.lede}>{state.data.description}</p>

          {state.data.tags.length > 0 && <p className={styles.meta}>{state.data.tags.join(' · ')}</p>}

          {(state.data.live_url || state.data.repo_url) && (
            <p className={styles.links}>
              {state.data.live_url && <ArrowLink to={state.data.live_url}>live</ArrowLink>}
              {state.data.repo_url && <ArrowLink to={state.data.repo_url}>source</ArrowLink>}
            </p>
          )}

          {state.data.thumbnail && <img className={styles.hero} src={state.data.thumbnail} alt="" />}

          {state.data.body && <Markdown>{state.data.body}</Markdown>}
        </>
      )}
    </article>
  )
}
