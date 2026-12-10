/**
 * Project screenshots come in two sizes: the original (1440 wide) and an 800-wide copy
 * made by scripts/resize_images.py (01-home.webp -> 01-home-800.webp).
 * srcset lets the browser pick the smaller one on phones and narrow windows.
 */
export const SMALL_WIDTH = 800
const FULL_WIDTH = 1440

const hasSmallCopy = (src: string) => src.startsWith('/img/projects/') && src.endsWith('.webp')

export function srcSetFor(src: string): string | undefined {
  if (!hasSmallCopy(src)) return undefined
  const small = src.replace(/\.webp$/, `-${SMALL_WIDTH}.webp`)
  return `${small} ${SMALL_WIDTH}w, ${src} ${FULL_WIDTH}w`
}

/** How wide each kind of image is drawn, so the browser can choose a size */
export const SIZES = {
  // Strip on a project page: nearly the full window on phones, about 70% on wide screens
  gallery: '(max-width: 850px) 100vw, 70vw',
  // Cards on /projects: one column on phones, two or three on wide screens
  card: '(max-width: 850px) 100vw, 40vw',
  // Floating preview in list view
  preview: '300px',
}
