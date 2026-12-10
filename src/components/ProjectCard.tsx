import { Link } from 'react-router-dom'
import type { ProjectSummary } from '../lib/types'
import { SIZES, srcSetFor } from '../lib/images'
import styles from './ProjectCard.module.css'

export default function ProjectCard({ project }: { project: ProjectSummary }) {
  const { slug, title, description, thumbnail, tags } = project

  return (
    <Link to={`/projects/${slug}`} className={styles.card}>
      <div className={styles.thumb} data-reveal={thumbnail ? undefined : 'dots'}>
        {thumbnail ? (
          <img src={thumbnail} srcSet={srcSetFor(thumbnail)} sizes={SIZES.card} alt="" loading="lazy" />
        ) : (
          // No screenshot yet: dotted placeholder with the project name
          <span className={styles.placeholder} aria-hidden="true">
            {title}
          </span>
        )}
      </div>
      <h2 className={styles.title}>
        {title}
        <span className={styles.arrow} aria-hidden="true">
          -&gt;
        </span>
      </h2>
      <p className={styles.description}>{description}</p>
      {tags.length > 0 && <p className={styles.tags}>{tags.join(' · ')}</p>}
    </Link>
  )
}
