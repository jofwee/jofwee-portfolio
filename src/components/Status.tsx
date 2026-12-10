import styles from './Status.module.css'

type Props =
  | { kind: 'loading'; label?: string }
  | { kind: 'empty'; label: string }
  | { kind: 'error'; error: Error }

/** Terminal-style one-liners for loading, empty and error states. */
export default function Status(props: Props) {
  if (props.kind === 'loading') {
    return (
      <p className={styles.line} role="status">
        <span className={styles.prompt}>$</span> {props.label ?? 'loading'}
        <span className={styles.cursor} aria-hidden="true">
          _
        </span>
      </p>
    )
  }
  if (props.kind === 'empty') {
    return <p className={`${styles.line} muted`}>// {props.label}</p>
  }
  return (
    <p className={styles.line} role="alert">
      <span className={styles.error}>error:</span> {props.error.message}
    </p>
  )
}
