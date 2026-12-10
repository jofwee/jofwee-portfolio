import { useEffect, useRef, useState, type FormEvent } from 'react'
import { sendMessage } from '../lib/queries'
import styles from './ContactForm.module.css'

const LIMITS = { name: 100, email: 254, body: 5000 }
const MIN_FILL_MS = 3000 // real people take longer than this; most bots don't

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string }

export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [bodyLength, setBodyLength] = useState(0)
  const mountedAt = useRef(0)

  useEffect(() => {
    mountedAt.current = Date.now()
  }, [status.kind])

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)

    // Spam checks: the hidden field is only filled by bots, and bots submit instantly.
    // Pretend it worked so they don't retry.
    if (data.get('website') || Date.now() - mountedAt.current < MIN_FILL_MS) {
      setStatus({ kind: 'sent' })
      return
    }

    setStatus({ kind: 'sending' })
    try {
      await sendMessage({
        name: String(data.get('name')).trim(),
        email: String(data.get('email')).trim(),
        body: String(data.get('body')).trim(),
      })
      form.reset()
      setBodyLength(0)
      setStatus({ kind: 'sent' })
    } catch (err) {
      setStatus({
        kind: 'error',
        message: (err as { message?: string })?.message ?? 'something went wrong',
      })
    }
  }

  if (status.kind === 'sent') {
    return (
      <div className={styles.sent} role="status">
        <p>
          <span className={styles.ok}>✓</span> message sent. i'll get back to you soon.
        </p>
        <button type="button" className={styles.linkButton} onClick={() => setStatus({ kind: 'idle' })}>
          send another -&gt;
        </button>
      </div>
    )
  }

  const sending = status.kind === 'sending'

  return (
    <form className={styles.form} onSubmit={onSubmit} aria-labelledby="contact-form-title">
      <h2 id="contact-form-title" className={styles.heading}>
        send a message
      </h2>

      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>name</span>
          <input name="name" required maxLength={LIMITS.name} autoComplete="name" disabled={sending} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>email</span>
          <input name="email" type="email" required maxLength={LIMITS.email} autoComplete="email" disabled={sending} />
        </label>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>
          message
          <span className={styles.count}>
            {bodyLength}/{LIMITS.body}
          </span>
        </span>
        <textarea
          name="body"
          required
          rows={6}
          maxLength={LIMITS.body}
          placeholder="tell me about your project, timeline and budget"
          onChange={(e) => setBodyLength(e.target.value.length)}
          disabled={sending}
        />
      </label>

      {/* Honeypot: hidden from people and screen readers */}
      <label className={styles.honeypot} aria-hidden="true">
        website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={sending}>
          {sending ? 'sending…' : 'send ->'}
        </button>
        {status.kind === 'error' && (
          <p className={styles.error} role="alert">
            error: {status.message}
          </p>
        )}
      </div>
    </form>
  )
}
