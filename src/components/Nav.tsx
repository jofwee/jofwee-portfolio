import { NavLink } from 'react-router-dom'
import { site } from '../lib/site'
import ScrambleText from './ScrambleText'
import styles from './Nav.module.css'

/** Path-style nav: "/about /projects …". A "->" appears before the hovered or current link. */
export default function Nav({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Main" className={className}>
      <ul className={styles.list}>
        {site.nav.map(({ to, label }) => (
          <li key={to}>
            <NavLink to={to} className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}>
              <span className={styles.arrow} aria-hidden="true">
                -&gt;
              </span>
              <ScrambleText text={`/${label}`} />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
