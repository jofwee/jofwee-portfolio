import { useEffect, useRef, type CSSProperties } from 'react'
import { useAsync } from '../hooks/useAsync'
import { getContributions, type Day } from '../lib/queries'
import Status from './Status'
import styles from './Contributions.module.css'

/** Groups days into week columns (Sunday first), padding the first week. */
function toWeeks(days: Day[]): (Day | null)[][] {
  const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay()
  const cells: (Day | null)[] = [...Array(first).fill(null), ...days]
  const weeks: (Day | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export default function Contributions({ user }: { user: string }) {
  const state = useAsync(`contributions:${user}`, () => getContributions(user))
  const scroller = useRef<HTMLDivElement>(null)

  // On narrow screens the graph scrolls sideways: start at the most recent weeks.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [state.status])

  if (state.status === 'loading') return <Status kind="loading" label={`git log --author=${user}`} />
  if (state.status === 'error') return <Status kind="error" error={state.error} />

  const { total, contributions } = state.data
  const weeks = toWeeks(contributions)

  return (
    <figure className={styles.figure}>
      <div className={styles.scroller} ref={scroller}>
        <div
          className={styles.graph}
          data-reveal="stagger"
          data-reveal-motion="grow"
          data-reveal-step="14"
          role="img"
          aria-label={`${total.lastYear} github contributions in the last year`}
        >
          {weeks.map((week, w) => (
            // Hue shifts from purple (oldest) to cyan (newest), like the reference
            <div key={w} className={styles.week} style={{ '--t': w / (weeks.length - 1) } as CSSProperties}>
              {week.map((day, d) =>
                day ? (
                  <span
                    key={day.date}
                    className={styles.cell}
                    data-level={day.level}
                    title={`${day.count} contribution${day.count === 1 ? '' : 's'} on ${day.date}`}
                  />
                ) : (
                  <span key={`pad-${d}`} className={styles.pad} />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <figcaption className={styles.caption}>
        {total.lastYear} contributions in the last year
      </figcaption>
    </figure>
  )
}
