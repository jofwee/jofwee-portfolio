import { useState } from 'react'
import PageTitle from '../components/PageTitle'
import ProjectCard from '../components/ProjectCard'
import ProjectList from '../components/ProjectList'
import Status from '../components/Status'
import { useAsync } from '../hooks/useAsync'
import { getProjects } from '../lib/queries'
import styles from './Projects.module.css'

type View = 'grid' | 'list'
const VIEW_KEY = 'projects-view'

const savedView = (): View => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

export default function Projects() {
  const state = useAsync('projects', getProjects)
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
        <PageTitle count={state.status === 'success' ? state.data.length : undefined}>projects</PageTitle>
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

      {state.status === 'loading' && <Status kind="loading" label="ls ./projects" />}
      {state.status === 'error' && <Status kind="error" error={state.error} />}
      {state.status === 'success' &&
        (state.data.length === 0 ? (
          <Status kind="empty" label="no projects yet" />
        ) : view === 'list' ? (
          <ProjectList projects={state.data} />
        ) : (
          <ul className={styles.grid} data-reveal="stagger" data-reveal-step="90">
            {state.data.map((p) => (
              <li key={p.id}>
                <ProjectCard project={p} />
              </li>
            ))}
          </ul>
        ))}
    </>
  )
}
