import { useState } from 'react'
import { Link } from 'react-router-dom'
import HoverPreview from './HoverPreview'
import type { ProjectSummary } from '../lib/types'
import styles from './ProjectList.module.css'

/** Text-only project list; hovering a row shows a floating preview. */
export default function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  const [active, setActive] = useState<ProjectSummary | null>(null)

  return (
    <>
      <ul className={styles.list} onPointerLeave={() => setActive(null)}>
        {projects.map((p) => (
          <li key={p.slug}>
            <Link to={`/projects/${p.slug}`} className={styles.row} onPointerEnter={() => setActive(p)}>
              <span className={styles.title}>
                {p.title}
                <span className={styles.arrow} aria-hidden="true">
                  -&gt;
                </span>
              </span>
              <span className={styles.description}>{p.description}</span>
              {p.tags.length > 0 && <span className={styles.tags}>{p.tags.join(' · ')}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <HoverPreview project={active} />
    </>
  )
}
