import { useEffect, useRef, useState } from 'react'
import ArrowLink from '../components/ArrowLink'
import ContactForm from '../components/ContactForm'
import PageTitle from '../components/PageTitle'
import { site, type ContactLink } from '../lib/site'
import styles from './Contact.module.css'

export default function Contact() {
  const { blurb, links } = site.contact

  return (
    <>
      <PageTitle>contact</PageTitle>
      <p className={styles.blurb}>{blurb}</p>

      <ul className={styles.list}>
        {links.map((link) => (
          <li key={link.label} className={styles.row}>
            <span className={styles.label}>{link.label}</span>
            {link.href ? <ArrowLink to={link.href}>{link.value}</ArrowLink> : <CopyValue link={link} />}
          </li>
        ))}
      </ul>

      <div className={styles.formWrap} data-reveal="rise">
        <ContactForm />
      </div>
    </>
  )
}

/** For handles without a URL (e.g. Discord): click to copy. */
function CopyValue({ link }: { link: ContactLink }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    const ok = await copyText(link.value)
    setStatus(ok ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus('idle'), 1500)
  }

  return (
    <button type="button" className={styles.copy} onClick={copy} aria-label={`copy ${link.label} username ${link.value}`}>
      <span>{link.value}</span>
      <span className={styles.copyHint} aria-live="polite">
        {status === 'copied' ? 'copied!' : status === 'failed' ? 'copy failed' : '[copy]'}
      </span>
    </button>
  )
}

/** Clipboard API first; falls back to execCommand where the API is blocked. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}
