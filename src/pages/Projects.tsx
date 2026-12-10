import { useState } from 'react'
import PageTitle from '../components/PageTitle'
import ProjectCard from '../components/ProjectCard'
import ProjectList from '../components/ProjectList'
import Status from '../components/Status'
import { projects } from '../content/projects'
import type { ProjectKind, ProjectSummary } from '../lib/types'
import styles from './Projects.module.css'

type View = 'grid' | 'list'

const SECTIONS: { kind: ProjectKind; heading: string }[] = [
  { kind: 'project', heading: 'projects' },
  { kind: 'commission', heading: 'commissions' },
]
const VIEW_KEY = 'projects-view'

const savedView = (): View => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

export default function Projects() {
  const [view, setView] = useState<View>(savedView)

  const choose = (v: View) => {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      // storage can be blocked (private mode); the choice just won't persist
    }
  }

  return (
    <>
      <div className={styles.head}>
        <PageTitle count={projects.length}>projects</PageTitle>
        <div className={styles.toggle} role="group" aria-label="layout">
          {(['grid', 'list'] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={styles.toggleButton}
              aria-pressed={view === v}
              onClick={() => choose(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {projects.length === 0 ? (
        <Status kind="empty" label="no projects yet" />
      ) : (
        SECTIONS.map(({ kind, heading }) => {
          const items = projects.filter((p) => p.kind === kind)
          if (items.length === 0) return null
          return (
            <section key={kind} className={styles.section} aria-labelledby={`section-${kind}`}>
              <h2 id={`section-${kind}`} className={styles.sectionHeading}>
                {heading}
                <span className={styles.count}>[{items.length}]</span>
              </h2>
              <Items items={items} view={view} />
            </section>
          )
        })
      )}
    </>
  )
}

function Items({ items, view }: { items: ProjectSummary[]; view: View }) {
  if (view === 'list') return <ProjectList projects={items} />
  return (
    <ul className={styles.grid} data-reveal="stagger" data-reveal-step="90">
      {items.map((p) => (
        <li key={p.slug}>
          <ProjectCard project={p} />
        </li>
      ))}
    </ul>
  )
}
