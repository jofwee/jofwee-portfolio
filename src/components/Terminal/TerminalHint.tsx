import { openTerminal } from './events'
import styles from './Terminal.module.css'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

/** Small button that opens the terminal; shows the shortcut on keyboards, ">_" on touch screens. */
export default function TerminalHint({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      className={`${styles.hint} ${className}`}
      onClick={openTerminal}
      aria-label="open terminal"
      aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
    >
      <span className={styles.hintKeys}>[{isMac ? '⌘' : 'ctrl'} k]</span>
      <span className={styles.hintTouch}>[&gt;_]</span>
    </button>
  )
}
