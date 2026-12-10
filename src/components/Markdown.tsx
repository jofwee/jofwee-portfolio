import { useEffect, useState } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Options } from 'react-markdown'
import { Link } from 'react-router-dom'
import styles from './Markdown.module.css'

const components: Components = {
  // Internal links use the router; external ones open in a new tab.
  a: ({ href = '', children }) =>
    href.startsWith('/') ? (
      <Link to={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
  img: ({ src, alt }) => <img src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} loading="lazy" />,
}

const NO_PLUGINS: NonNullable<Options['rehypePlugins']> = []
const hasCodeBlock = (md: string) => /^ {0,3}(```|~~~)/m.test(md)

/**
 * Renders blog posts and project write-ups. Raw HTML in the markdown is ignored (safe by default).
 * The syntax highlighter (the heaviest library on the site) is only downloaded for text that
 * has code blocks; until it arrives the code shows unhighlighted.
 */
export default function Markdown({ children }: { children: string }) {
  const [rehypePlugins, setRehypePlugins] = useState(NO_PLUGINS)
  const needsHighlight = hasCodeBlock(children)

  useEffect(() => {
    if (!needsHighlight) return
    let live = true
    void import('rehype-highlight').then(({ default: rehypeHighlight }) => {
      if (live) setRehypePlugins([rehypeHighlight])
    })
    return () => {
      live = false
    }
  }, [needsHighlight])

  return (
    <div className={styles.prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={rehypePlugins} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
}
