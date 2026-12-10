export const MATRIX_EVENT = 'dotfield:matrix'

/** Turns the background into falling green rain for a few seconds (terminal: `matrix`). */
export const startMatrix = () => window.dispatchEvent(new Event(MATRIX_EVENT))
