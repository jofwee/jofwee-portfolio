import ArrowLink from '../components/ArrowLink'
import Contributions from '../components/Contributions'
import PageTitle from '../components/PageTitle'
import { site } from '../lib/site'
import styles from './About.module.css'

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
    </>
  )
}
