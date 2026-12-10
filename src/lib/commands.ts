import { site } from './site'
import { startMatrix } from '../components/dotfieldEvents'
import { replayIntro } from '../components/Intro/events'
import { THEMES, getTheme, isTheme, setTheme } from '../hooks/useTheme'

export type Line = { kind: 'input' | 'output' | 'error' | 'muted'; text: string }

export type CommandContext = {
  navigate: (to: string) => void
  close: () => void
  clear: () => void
}

export type Command = {
  description: string
  usage?: string
  /** Suggestions for Tab completion of the first argument. */
  complete?: () => string[]
  run: (args: string[], ctx: CommandContext) => Line[] | void
  /** Left out of `help` (easter eggs live here in Phase 7). */
  hidden?: boolean
}

const out = (...text: string[]): Line[] => text.map((t) => ({ kind: 'output', text: t }))
const err = (text: string): Line[] => [{ kind: 'error', text }]
const muted = (text: string): Line => ({ kind: 'muted', text })

const pages = () => site.nav.map((n) => n.label)
const files = ['about.txt', 'contact.txt']
const openTargets = () => site.contact.links.filter((l) => l.href).map((l) => l.label)

/** "/projects/", "./projects", "projects" → "projects"; "~", "..", "" → home */
const normalizePath = (raw = '') => raw.replace(/^~\/?/, '').replace(/^\.?\//, '').replace(/\/+$/, '')

export const commands: Record<string, Command> = {
  help: {
    description: 'list commands',
    run: () => {
      const visible = Object.entries(commands).filter(([, c]) => !c.hidden)
      const width = Math.max(...visible.map(([name, c]) => (c.usage ?? name).length))
      return [
        ...visible.map(([name, c]) => ({ kind: 'output' as const, text: `${(c.usage ?? name).padEnd(width + 3)}${c.description}` })),
        muted('tab completes · ↑/↓ history · esc closes'),
      ]
    },
  },

  ls: {
    description: 'list pages and files',
    run: () => out([...pages().map((p) => `${p}/`), ...files].join('   ')),
  },

  cd: {
    usage: 'cd <page>',
    description: 'go to a page (cd ~ for home)',
    complete: pages,
    run: ([target], ctx) => {
      const path = normalizePath(target)
      if (path === '' || path === '..' || path === 'home') {
        ctx.navigate('/')
        ctx.close()
        return
      }
      const [first] = path.split('/')
      if (!pages().includes(first)) return err(`cd: no such page: ${target}`)
      ctx.navigate(`/${path}`)
      ctx.close()
    },
  },

  cat: {
    usage: 'cat <file>',
    description: 'print a file',
    complete: () => files,
    run: ([file]) => {
      if (!file) return err('cat: missing file. try: cat about.txt')
      if (file === 'about.txt') {
        return [...out(...site.about.bio, ''), muted(`location: ${site.location}`), ...(site.about.currently ? [muted(`currently: ${site.about.currently}`)] : [])]
      }
      if (file === 'contact.txt') {
        const width = Math.max(...site.contact.links.map((l) => l.label.length))
        return [muted(site.contact.blurb), ...out(...site.contact.links.map((l) => `${l.label.padEnd(width + 2)}${l.value}`))]
      }
      return err(`cat: ${file}: no such file`)
    },
  },

  open: {
    usage: 'open <site>',
    description: 'open a link in a new tab',
    complete: openTargets,
    run: ([target]) => {
      if (!target) return [muted(`usage: open <${openTargets().join('|')}>`)]
      const link = site.contact.links.find((l) => l.label === target.toLowerCase() && l.href)
      if (!link?.href) return err(`open: unknown site: ${target}`)
      if (link.href.startsWith('mailto:')) window.location.href = link.href
      else window.open(link.href, '_blank', 'noopener,noreferrer')
      return out(`opening ${link.label}…`)
    },
  },

  echo: {
    usage: 'echo <text>',
    description: 'print text',
    run: (args) => out(args.join(' ')),
  },

  theme: {
    usage: 'theme <name>',
    description: 'switch colours',
    complete: () => [...THEMES],
    run: ([name]) => {
      if (!name) return [muted(`current: ${getTheme()}`), ...out(`themes: ${THEMES.join(', ')}`)]
      if (!isTheme(name)) return err(`theme: unknown theme: ${name}. try: ${THEMES.join(', ')}`)
      setTheme(name)
      return out(`theme set to ${name}`)
    },
  },

  intro: {
    description: 'replay the intro',
    run: (_args, ctx) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return [muted('the intro is off (reduced motion is on).')]
      }
      ctx.close()
      replayIntro()
    },
  },

  // ── Easter eggs (hidden from help) ──────────────────────
  whoami: {
    hidden: true,
    description: 'who am i',
    run: () => out(`${site.name} (${site.fullName})`, `based in the ${site.location}`, site.status ? `currently: ${site.status}` : ''),
  },

  sudo: {
    hidden: true,
    description: 'superuser',
    complete: () => ['hire-me'],
    run: ([what], ctx) => {
      if (what !== 'hire-me') return err(`${site.name} is not in the sudoers file. this incident will be reported.`)
      if (site.about.resume) {
        window.open(site.about.resume, '_blank', 'noopener')
        return out('[sudo] password accepted. opening résumé…')
      }
      ctx.navigate('/contact')
      ctx.close()
    },
  },

  coffee: {
    hidden: true,
    description: 'brew',
    run: () =>
      out(
        '      ( (',
        '       ) )',
        '    ........',
        '    |      |]',
        '    \\      /',
        "     `----'",
        'here, have a coffee ☕',
      ),
  },

  matrix: {
    hidden: true,
    description: 'wake up',
    run: (_args, ctx) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return [muted('the matrix is paused (reduced motion is on).')]
      }
      startMatrix()
      ctx.close()
    },
  },

  clear: {
    description: 'clear the screen',
    run: (_args, ctx) => ctx.clear(),
  },

  exit: {
    description: 'close the terminal',
    run: (_args, ctx) => ctx.close(),
  },
}

/** Splits input into a command and its arguments. */
export const parse = (input: string) => {
  const [name = '', ...args] = input.trim().split(/\s+/)
  return { name: name.toLowerCase(), args }
}

/** Tab completion: returns the completed input and, when ambiguous, the options. */
export function complete(input: string): { value: string; options: string[] } {
  const endsWithSpace = /\s$/.test(input)
  const parts = input.trimStart().split(/\s+/)

  if (parts.length === 1 && !endsWithSpace) {
    const names = Object.keys(commands).filter((n) => !commands[n].hidden && n.startsWith(parts[0]))
    return fill(input, parts[0], names, '')
  }

  const command = commands[parts[0]?.toLowerCase()]
  if (!command?.complete || parts.length > 2) return { value: input, options: [] }
  const partial = endsWithSpace ? '' : (parts[1] ?? '')
  const matches = command.complete().filter((o) => o.startsWith(partial))
  return fill(input, partial, matches, `${parts[0]} `)
}

function fill(input: string, partial: string, matches: string[], prefix: string) {
  if (matches.length === 0) return { value: input, options: [] }
  if (matches.length === 1) return { value: `${prefix}${matches[0]} `, options: [] }
  // Extend to the longest shared prefix, and show the options
  let common = matches[0]
  for (const m of matches) while (!m.startsWith(common)) common = common.slice(0, -1)
  return { value: `${prefix}${common.length > partial.length ? common : partial}`, options: matches }
}
