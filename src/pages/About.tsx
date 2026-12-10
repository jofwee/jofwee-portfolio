import ArrowLink from '../components/ArrowLink'
import Contributions from '../components/Contributions'
import PageTitle from '../components/PageTitle'
import { site } from '../lib/site'
import styles from './About.module.css'

// Colophon: the palette swatches read the theme's own colour variables, so they follow the theme switch.
// Dark labels on the light swatches and light labels on the dark ones, in every theme.
const PALETTE: { name: string; label: 'dark' | 'light' }[] = [
  { name: 'bg', label: 'light' },
  { name: 'bg-raised', label: 'light' },
  { name: 'border', label: 'light' },
  { name: 'muted', label: 'dark' },
  { name: 'text', label: 'dark' },
  { name: 'text-hi', label: 'dark' },
  { name: 'accent-1', label: 'dark' },
  { name: 'accent-2', label: 'dark' },
  { name: 'accent-3', label: 'dark' },
]
const STACK = ['react', 'vite', 'react router', 'supabase', 'vercel']
const FONTS = [
  { name: 'space mono', font: 'var(--font-mono)' },
  { name: 'space grotesk', font: 'var(--font-sans)' },
]

export default function About() {
  const { bio, currently, skills, timeline, resume, photo } = site.about

  return (
    <>
      <PageTitle>about</PageTitle>

      <section className={styles.section} aria-labelledby="bio">
        <h2 id="bio" className={styles.heading}>
          bio
        </h2>
        <div className={photo ? styles.intro : undefined}>
          <div>
            <div className={styles.bio}>
              {bio.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <p className={styles.meta}>
              <span className="muted">location:</span> {site.location}
              {currently && (
                <>
                  <br />
                  <span className="muted">currently:</span> {currently}
                </>
              )}
            </p>
          </div>
          {photo && (
            <figure className={styles.photoFigure}>
              <img className={styles.photo} src={photo} alt={site.about.photoAlt} width={480} height={600} decoding="async" />
              <figcaption className={styles.photoCaption}>~/me.webp</figcaption>
            </figure>
          )}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="skills">
        <h2 id="skills" className={styles.heading}>
          skills
        </h2>
        <dl className={styles.skills}>
          {skills.map(({ group, items }) => (
            <div key={group} className={styles.skillRow}>
              <dt className={styles.skillGroup}>{group}</dt>
              <dd>
                <ul className={styles.tags} data-reveal="stagger" data-reveal-step="35">
                  {items.map((item) => (
                    <li key={item} className={styles.tag}>
                      {item}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {site.github && (
        <section className={styles.section} aria-labelledby="contributions">
          <h2 id="contributions" className={styles.heading}>
            contributions
          </h2>
          <Contributions user={site.github} />
        </section>
      )}

      <section className={styles.section} aria-labelledby="timeline">
        <h2 id="timeline" className={styles.heading}>
          timeline
        </h2>
        <ol className={styles.timeline}>
          {timeline.map((t) => (
            <li key={t.title + t.org} className={styles.entry}>
              <span className={styles.dates}>{t.dates}</span>
              <div>
                <p className={styles.title}>
                  {t.title} <span className="muted">@</span>{' '}
                  {t.href ? <ArrowLink to={t.href}>{t.org}</ArrowLink> : t.org}
                </p>
                {t.note && <p className={styles.note}>{t.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {resume && (
        <section className={styles.section}>
          <ArrowLink to={resume}>résumé.pdf</ArrowLink>
        </section>
      )}

      <section className={styles.section} aria-labelledby="colophon">
        <h2 id="colophon" className={styles.heading}>
          colophon
        </h2>
        {site.repo && (
          <p className={styles.colophonLine}>
            <ArrowLink to={site.repo}>github repo</ArrowLink>
          </p>
        )}
        <p className={styles.colophonLine}>
          <span className="muted">stack -&gt;</span> {STACK.join(' / ')}
        </p>
        <p className={styles.colophonLine}>
          <span className="muted">fonts -&gt;</span>{' '}
          {FONTS.map((f, i) => (
            <span key={f.name}>
              {i > 0 && ' / '}
              <span style={{ fontFamily: f.font }}>{f.name}</span>
            </span>
          ))}
        </p>
        <ul className={styles.palette} aria-label="colour palette of the current theme" data-reveal="stagger" data-reveal-step="35">
          {PALETTE.map(({ name, label }) => (
            <li
              key={name}
              className={`${styles.swatch} ${label === 'dark' ? styles.labelDark : styles.labelLight}`}
              style={{ background: `var(--${name})` }}
            >
              {name}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
