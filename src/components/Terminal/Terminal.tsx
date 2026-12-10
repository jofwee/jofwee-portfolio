import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { commands, complete, parse, type Line } from '../../lib/commands'
import { site } from '../../lib/site'
import { OPEN_EVENT } from './events'
import styles from './Terminal.module.css'

const PROMPT = `${site.name}@site:~$`
const WELCOME: Line[] = [
  { kind: 'muted', text: `welcome to ${site.name}'s site. type "help" to see what you can do.` },
]

const lineClass: Record<Line['kind'], string> = {
  input: styles.lineInput,
  output: styles.lineOutput,
  error: styles.error,
  muted: styles.muted,
}


const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

/** Command palette styled as a terminal. Ctrl/⌘+K or "/" to open, Esc to close. */
export default function Terminal() {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<Line[]>(WELCOME)
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number | null>(null)

  const open = useCallback(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    inputRef.current?.focus()
  }, [])

  const close = useCallback(() => dialogRef.current?.close(), [])

  // Global shortcuts
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (dialogRef.current?.open) close()
        else open()
      } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_EVENT, open)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_EVENT, open)
    }
  }, [open, close])

  // Keep the newest output in view
  useEffect(() => {
    const el = outputRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])

  const run = (raw: string) => {
    const echo: Line = { kind: 'input', text: `${PROMPT} ${raw}` }
    const { name, args } = parse(raw)
    if (!name) {
      setLines((l) => [...l, echo])
      return
    }

    setHistory((h) => (h[h.length - 1] === raw ? h : [...h, raw]))
    setHistoryIndex(null)

    const command = commands[name]
    if (!command) {
      setLines((l) => [...l, echo, { kind: 'error', text: `command not found: ${name}. try "help"` }])
      return
    }

    let cleared = false
    const result = command.run(args, {
      navigate,
      close,
      clear: () => {
        cleared = true
      },
    })
    setLines((l) => (cleared ? [] : [...l, echo, ...(result ?? [])]))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      run(input)
      setInput('')
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const { value, options } = complete(input)
      setInput(value)
      if (options.length > 1) setLines((l) => [...l, { kind: 'muted', text: options.join('   ') }])
    } else if (e.key === 'ArrowUp' && history.length) {
      e.preventDefault()
      const i = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1)
      setHistoryIndex(i)
      setInput(history[i])
    } else if (e.key === 'ArrowDown' && historyIndex !== null) {
      e.preventDefault()
      const i = historyIndex + 1
      if (i >= history.length) {
        setHistoryIndex(null)
        setInput('')
      } else {
        setHistoryIndex(i)
        setInput(history[i])
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="terminal"
      // Click on the backdrop (the dialog element itself, outside the panel) closes it
      onClick={(e) => e.target === dialogRef.current && close()}
    >
      <div className={styles.panel} onClick={() => inputRef.current?.focus()}>
        <div className={styles.titlebar}>
          <span>{PROMPT}</span>
          <button type="button" className={styles.esc} onClick={close} aria-label="close terminal">
            [esc]
          </button>
        </div>

        <div ref={outputRef} className={styles.output} role="log" aria-live="polite">
          {lines.map((line, i) => (
            <div key={i} className={lineClass[line.kind]}>
              {line.text || ' '}
            </div>
          ))}
        </div>

        <label className={styles.prompt}>
          <span aria-hidden="true">$</span>
          <span className="sr-only">command</span>
          <input
            ref={inputRef}
            className={styles.input}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="type help"
          />
        </label>
      </div>
    </dialog>
  )
}
