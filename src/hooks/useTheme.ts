import { useSyncExternalStore } from 'react'

export const THEMES = ['default', 'gruvbox', 'light'] as const
export type Theme = (typeof THEMES)[number]

const KEY = 'theme'
const listeners = new Set<() => void>()

export const isTheme = (v: unknown): v is Theme => THEMES.includes(v as Theme)

export function getTheme(): Theme {
  const t = document.documentElement.dataset.theme
  return isTheme(t) ? t : 'default'
}

/** Applies and remembers a theme. index.html applies the saved one before first paint. */
export function setTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'default') delete root.dataset.theme
  else root.dataset.theme = theme

  const color = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)

  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // storage blocked: theme lasts for this visit only
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useTheme(): [Theme, (t: Theme) => void] {
  return [useSyncExternalStore(subscribe, getTheme, () => 'default'), setTheme]
}
