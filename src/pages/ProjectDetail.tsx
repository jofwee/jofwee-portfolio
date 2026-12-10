import { Link, useParams } from 'react-router-dom'
import ArrowLink from '../components/ArrowLink'
import Gallery from '../components/Gallery'
import Markdown from '../components/Markdown'
import PageTitle from '../components/PageTitle'
import ScrambleText from '../components/ScrambleText'
import { projects } from '../content/projects'
import NotFound from './NotFound'
import styles from './Detail.module.css'

export default function ProjectDetail() {
  const { slug = '' } = useParams()
  const project = projects.find((p) => p.slug === slug)
  if (!project) return <NotFound />

  // The strip shows the screenshots; projects without any fall back to their thumbnail
  const images = project.images.length ? project.images : project.thumbnail ? [project.thumbnail] : []

  // Previous/next stay within the same section (projects or commissions) and wrap around
  const section = projects.filter((p) => p.kind === project.kind)
  const at = section.indexOf(project)
  const prev = section.length > 1 ? section[(at - 1 + section.length) % section.length] : null
  const next = section.length > 1 ? section[(at + 1) % section.length] : null

  // Like the reference: heading in the text column, screenshots across the window, write-up below
  return (
    <article>
      <div className="container">
        <Link to="/projects" className={styles.back}>
          &lt;- /projects
        </Link>

        <div className={styles.titleRow}>
          <PageTitle>{project.title}</PageTitle>
          {(project.live_url || project.repo_url) && (
            <p className={styles.links}>
              {project.live_url && <ArrowLink to={project.live_url}>site</ArrowLink>}
              {project.repo_url && <ArrowLink to={project.repo_url}>source</ArrowLink>}
            </p>
          )}
        </div>
        <p className={styles.tagline}>{project.description}</p>
        {project.tags.length > 0 && <p className={styles.meta}>{project.tags.join(' · ')}</p>}
      </div>

      <Gallery images={images} label={project.title} />

      {project.body && (
        <div className="container">
          <Markdown>{project.body}</Markdown>
        </div>
      )}

      {prev && next && (
        <nav className={`container ${styles.pager}`} aria-label={project.kind === 'commission' ? 'more commissions' : 'more projects'}>
          <Link to={`/projects/${prev.slug}`} className={styles.pagerLink} rel="prev">
            <span className={styles.pagerDir}>&lt;- previous</span>
            <ScrambleText text={prev.title} />
          </Link>
          <Link to={`/projects/${next.slug}`} className={`${styles.pagerLink} ${styles.pagerNext}`} rel="next">
            <span className={styles.pagerDir}>next -&gt;</span>
            <ScrambleText text={next.title} />
          </Link>
        </nav>
      )}
    </article>
  )
}
