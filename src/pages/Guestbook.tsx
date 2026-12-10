import { useEffect, useRef, useState, type FormEvent } from 'react'
import PageTitle from '../components/PageTitle'
import Status from '../components/Status'
import { useAsync } from '../hooks/useAsync'
import { formatDate, getGuestbook, signGuestbook } from '../lib/queries'
import styles from './Guestbook.module.css'

const LIMITS = { name: 40, message: 140 }
const MIN_FILL_MS = 2500

// PostgREST says this when supabase/guestbook.sql hasn't been run yet
const notSetUp = (e: Error) => /guestbook/.test(e.message) && /schema cache|does not exist/.test(e.message)

export default function Guestbook() {
  const state = useAsync('guestbook', getGuestbook)

  return (
    <>
      <PageTitle count={state.status === 'success' ? state.data.length : undefined}>guestbook</PageTitle>
      <p className={styles.intro}>leave a note! new entries show up once i've approved them.</p>

      <SignForm />

      <section aria-label="entries" className={styles.entries}>
        {state.status === 'loading' && <Status kind="loading" label="tail guestbook.log" />}
        {state.status === 'error' &&
          (notSetUp(state.error) ? (
            <Status kind="empty" label="guestbook isn't set up yet" />
          ) : (
            <Status kind="error" error={state.error} />
          ))}
        {state.status === 'success' &&
          (state.data.length === 0 ? (
            <Status kind="empty" label="no notes yet. be the first!" />
          ) : (
            <ol className={styles.list}>
              {state.data.map((e) => (
                <li key={e.id} className={styles.entry}>
                  <time className={styles.date} dateTime={e.created_at}>
                    [{formatDate(e.created_at)}]
                  </time>{' '}
                  <span className={styles.name}>{e.name}:</span> <span className={styles.message}>{e.message}</span>
                </li>
              ))}
            </ol>
          ))}
      </section>
    </>
  )
}

type FormStatus = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string }

function SignForm() {
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle' })
  const [length, setLength] = useState(0)
  const shownAt = useRef(0)

  useEffect(() => {
    shownAt.current = Date.now()
  }, [status.kind])

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)

    // Bots fill the hidden field or submit instantly; pretend it worked
    if (data.get('website') || Date.now() - shownAt.current < MIN_FILL_MS) {
      setStatus({ kind: 'sent' })
      return
    }

    setStatus({ kind: 'sending' })
    try {
      await signGuestbook({
        name: String(data.get('name')).trim(),
        message: String(data.get('message')).trim(),
      })
      form.reset()
      setLength(0)
      setStatus({ kind: 'sent' })
    } catch (err) {
      const message = (err as { message?: string })?.message ?? 'something went wrong'
      setStatus({ kind: 'error', message: notSetUp(new Error(message)) ? "guestbook isn't set up yet" : message })
    }
  }

  if (status.kind === 'sent') {
    return (
      <div className={styles.sent} role="status">
        <p>
          <span className={styles.ok}>✓</span> thanks! your note will appear once it's approved.
        </p>
        <button type="button" className={styles.linkButton} onClick={() => setStatus({ kind: 'idle' })}>
          sign again -&gt;
        </button>
      </div>
    )
  }

  const sending = status.kind === 'sending'

  return (
    <form className={styles.form} data-reveal="rise" onSubmit={onSubmit} aria-label="sign the guestbook">
      <label className={styles.field}>
        <span className={styles.label}>name</span>
        <input name="name" required maxLength={LIMITS.name} autoComplete="nickname" disabled={sending} />
      </label>
      <label className={`${styles.field} ${styles.grow}`}>
        <span className={styles.label}>
          message
          <span className={styles.count}>
            {length}/{LIMITS.message}
          </span>
        </span>
        <input
          name="message"
          required
          maxLength={LIMITS.message}
          placeholder="say hi"
          onChange={(e) => setLength(e.target.value.length)}
          disabled={sending}
        />
      </label>

      {/* Honeypot: hidden from people and screen readers */}
      <label className={styles.honeypot} aria-hidden="true">
        website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      <button type="submit" className={styles.submit} disabled={sending}>
        {sending ? 'signing…' : 'sign ->'}
      </button>

      {status.kind === 'error' && (
        <p className={styles.error} role="alert">
          error: {status.message}
        </p>
      )}
    </form>
  )
}
