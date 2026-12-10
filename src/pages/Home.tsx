import { useEffect } from 'react'
import Logo from '../components/Logo'
import Nav from '../components/Nav'
import TerminalHint from '../components/Terminal/TerminalHint'
import { site } from '../lib/site'
import styles from './Home.module.css'

export default function Home() {
  useEffect(() => {
    document.title = site.name
  }, [])

  return (
    <section className={styles.hero}>
      <h1 className={styles.name}>
        {/* the load intro's name lands here (components/Intro) */}
        <span data-intro-name>{site.name}</span>
        <Logo size={44} />
      </h1>
      <p className={styles.intro}>{site.intro}</p>
      <Nav className={styles.nav} />
      <p className={styles.hint}>
        or open the terminal <TerminalHint />
      </p>
    </section>
  )
}
