import { useLocation } from 'react-router-dom'
import ArrowLink from '../components/ArrowLink'
import PageTitle from '../components/PageTitle'
import styles from './NotFound.module.css'

export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <>
      <PageTitle>404</PageTitle>
      <pre className={styles.term}>
        <span className="muted">$ cd {pathname}</span>
        {'\n'}
        <span className={styles.error}>error:</span> path not found
      </pre>
      <ArrowLink to="/">/home</ArrowLink>
    </>
  )
}
