export const OPEN_EVENT = 'terminal:open'

/** Opens the terminal from anywhere (e.g. the nav hint button). */
export const openTerminal = () => window.dispatchEvent(new Event(OPEN_EVENT))
