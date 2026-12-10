import { useEffect, useRef, useState } from 'react'
import { useNavigation } from 'react-router-dom'
import styles from './NavProgress.module.css'

type Phase = 'idle' | 'loading' | 'done'

/**
 * Slim gradient bar along the top while the next page preloads.
 * It only appears if loading takes longer than a blink (CSS delay), then
 * creeps toward the end, and shoots to 100% and fades when the page switches.
 */
export default function NavProgress() {
  const navigating = useNavigation().state !== 'idle'
  const [phase, setPhase] = useState<Phase>('idle')
  const timer = useRef(0)

  // Adjust during render when navigation starts or stops (no effect needed for that part)
  if (navigating && phase !== 'loading') setPhase('loading')
  if (!navigating && phase === 'loading') setPhase('done')

  useEffect(() => {
    if (phase !== 'done') return
    timer.current = window.setTimeout(() => setPhase('idle'), 450)
    return () => window.clearTimeout(timer.current)
  }, [phase])

  return <div className={styles.bar} data-phase={phase} aria-hidden="true" />
}
