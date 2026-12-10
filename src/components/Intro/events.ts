/** Fired when the load intro finishes. */
export const INTRO_DONE = 'intro:done'
/** Fire to play the intro again (terminal: `intro`). */
export const INTRO_REPLAY = 'intro:replay'

export const replayIntro = () => window.dispatchEvent(new Event(INTRO_REPLAY))

/** The intro plays on every page load, unless the visitor asked for reduced motion. */
export const introPlaysOnLoad = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
