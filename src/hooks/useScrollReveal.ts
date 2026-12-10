import { useLayoutEffect, type RefObject } from 'react'

/*
 * Scroll reveal for everything below the fold.
 *
 *  · Text blocks (p, li, h2…) type themselves out with a block cursor as they scroll in.
 *    Uses the CSS Custom Highlight API: the untyped part is painted transparent, so the
 *    DOM and layout never change (React-safe, no page jumps).
 *  · [data-reveal="rise"]    the box rises and sharpens into place.
 *  · [data-reveal="stagger"] its children rise one after another (data-reveal-step = ms between).
 *  · img and [data-reveal="dots"] resolve out of a dot halftone, like the background.
 *
 * What's on screen when a page opens is left alone; data that loads in later animates even on screen.
 * Nothing happens with reduced motion.
 * Styles live in global.css (::highlight(reveal-*) and [data-reveal-state]).
 */

const TEXT = 'h2, h3, h4, p, li, dt, dd, blockquote, figcaption, pre, td, th'
const SKIP = 'h1, nav, form, button, dialog, [data-reveal-skip]'
const BOX_SKIP = 'nav, dialog, [data-reveal-skip]'
const BOX = '[data-reveal], img'

const CHAR_MS = 14 // typing speed for short text…
const MAX_TYPE_MS = 900 // …but no block takes longer than this
const BATCH_GAP = 110 // ms between blocks that scroll in together
const BOX_STEP = 70 // default ms between stagger children

const supportsHighlights = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined'

type Typing = {
  el: Element
  nodes: Text[]
  total: number
  start: number
  duration: number
}

/**
 * @param onScreenToo  Also animate what's on screen when the page appears (page switches).
 *                     Off for the page the site loads on, where the load intro is the entrance.
 */
export function useScrollReveal(rootRef: RefObject<HTMLElement | null>, key: string, onScreenToo = false) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canType = supportsHighlights()
    let hidden = canType ? new Highlight() : null
    let cursor = canType ? new Highlight() : null
    if (hidden && cursor) {
      CSS.highlights.set('reveal-hidden', hidden)
      CSS.highlights.set('reveal-cursor', cursor)
    }

    const seen = new WeakSet<Element>()
    const pendingRanges = new Map<Element, Range>()
    const typing = new Set<Typing>()
    let raf = 0

    const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92

    /* ── Text ─────────────────────────────────────── */

    const textNodes = (el: Element) => {
      const out: Text[] = []
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      })
      while (walker.nextNode()) out.push(walker.currentNode as Text)
      return out
    }

    // Range from character `at` (counted across the text nodes) to the end of the element
    const rangeFrom = (t: Typing, at: number) => {
      let left = at
      for (const node of t.nodes) {
        const len = node.length
        if (left < len) {
          const r = new Range()
          r.setStart(node, left)
          r.setEndAfter(t.el.lastChild ?? t.el)
          return { rest: r, next: node, offset: left }
        }
        left -= len
      }
      return null
    }

    const tick = (now: number) => {
      hidden?.clear()
      cursor?.clear()
      for (const r of pendingRanges.values()) hidden?.add(r)

      for (const t of typing) {
        const elapsed = now - t.start
        if (elapsed < 0) {
          const r = new Range()
          r.selectNodeContents(t.el)
          hidden?.add(r)
          continue
        }
        const count = Math.floor((elapsed / t.duration) * t.total)
        const at = t.el.isConnected && count < t.total ? rangeFrom(t, count) : null
        if (!at) {
          typing.delete(t)
          continue
        }
        hidden?.add(at.rest)
        const c = new Range()
        c.setStart(at.next, at.offset)
        c.setEnd(at.next, Math.min(at.offset + 1, at.next.length))
        cursor?.add(c)
      }

      raf = typing.size ? requestAnimationFrame(tick) : 0
      if (!raf && hidden && cursor) {
        // Idle: keep only what's still waiting to scroll in, and no cursor. Swapped in as fresh
        // highlights: Chrome doesn't always repaint when one is only emptied, which could leave
        // the last letters hidden or a cursor block stuck on screen.
        hidden = new Highlight(...pendingRanges.values())
        cursor = new Highlight()
        CSS.highlights.set('reveal-hidden', hidden)
        CSS.highlights.set('reveal-cursor', cursor)
      }
    }

    const startTyping = (el: Element, delay: number) => {
      pendingRanges.delete(el)
      const nodes = textNodes(el)
      const total = nodes.reduce((n, node) => n + node.length, 0)
      if (!total) return
      typing.add({
        el,
        nodes,
        total,
        start: performance.now() + delay,
        duration: Math.min(MAX_TYPE_MS, total * CHAR_MS),
      })
      if (!raf) raf = requestAnimationFrame(tick)
    }

    /* ── Boxes ────────────────────────────────────── */

    const timers: number[] = []
    const showBox = (el: HTMLElement, delay: number) => {
      el.style.setProperty('--reveal-delay', `${delay}ms`)
      let extra = 0
      if (el.dataset.reveal === 'stagger') {
        const step = Number(el.dataset.revealStep) || BOX_STEP
        ;[...el.children].forEach((child, i) => (child as HTMLElement).style.setProperty('--reveal-i', String(i)))
        el.style.setProperty('--reveal-step', `${step}ms`)
        extra = el.children.length * step
      }
      el.dataset.revealState = 'shown'
      // Drop the effect styles once finished (masks and filters cost a little while they're on)
      timers.push(window.setTimeout(() => (el.dataset.revealState = 'done'), delay + extra + 1200))
    }

    /* ── Observe ──────────────────────────────────── */

    const io = new IntersectionObserver(
      (entries) => {
        const showing = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        let delay = 0
        for (const el of showing) {
          io.unobserve(el)
          if (el.matches(BOX)) showBox(el as HTMLElement, delay)
          else startTyping(el, delay)
          delay += BATCH_GAP
        }
        if (showing.length && !raf) raf = requestAnimationFrame(tick)
      },
      { rootMargin: '0px 0px -8% 0px' },
    )

    const isTextTarget = (el: Element) =>
      !el.closest(SKIP) && !el.parentElement?.closest('[data-reveal]') && !el.querySelector(BOX)

    // initial: only what's below the fold. Later (data that loads in): everything, even on screen
    const scan = (initial: boolean) => {
      // Boxes and images
      for (const el of root.querySelectorAll<HTMLElement>(BOX)) {
        if (seen.has(el)) continue
        seen.add(el)
        if (el.closest(BOX_SKIP) || (initial && !onScreenToo && !belowFold(el))) continue
        el.dataset.revealState = 'hidden'
        io.observe(el)
      }

      // Text: outermost matching block only (an li types its nested p along with it)
      if (!canType) return
      for (const el of root.querySelectorAll(TEXT)) {
        if (seen.has(el)) continue
        seen.add(el)
        if (!isTextTarget(el)) continue
        const outer = el.parentElement?.closest(TEXT)
        if (outer && root.contains(outer) && isTextTarget(outer)) continue
        if (initial && !onScreenToo && !belowFold(el)) continue
        const r = new Range()
        r.selectNodeContents(el)
        pendingRanges.set(el, r)
        hidden?.add(r)
        io.observe(el)
      }
    }

    scan(true)
    // Content that loads later (projects, posts, guestbook entries) is caught before it paints
    const mo = new MutationObserver(() => scan(false))
    mo.observe(root, { childList: true, subtree: true })

    return () => {
      mo.disconnect()
      io.disconnect()
      cancelAnimationFrame(raf)
      timers.forEach((t) => window.clearTimeout(t))
      if (canType) {
        CSS.highlights.delete('reveal-hidden')
        CSS.highlights.delete('reveal-cursor')
      }
    }
  }, [rootRef, key, onScreenToo])
}
