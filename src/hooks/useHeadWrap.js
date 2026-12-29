import { useLayoutEffect } from 'react'

// Dec 29 (Jade): a chat header keeps its title and buttons on one row unless a letter of the
// title (or the gray line under it) would sit under a button, or, at big text, the room left
// is so narrow that a word gets split across lines. Then the header gets "cf-head-wrap"
// (index.css): the title takes the whole top row, and the buttons go under it.
// Each check lays the header out on one row first and looks, all before the screen is drawn,
// so it never flickers or flips back and forth.
function hits(a, b) {
  return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5
}

function splitWord(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent || ''
    const re = /\S+/g
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const range = document.createRange()
      range.setStart(node, m.index)
      range.setEnd(node, m.index + m[0].length)
      const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)))
      if (lines.size > 1) return true
    }
  }
  return false
}

export function useHeadWrap(ref, deps) {
  useLayoutEffect(() => {
    const head = ref.current
    if (!head) return undefined
    const check = () => {
      const info = head.querySelector('.cf-head-info')
      if (!info) return
      head.classList.remove('cf-head-wrap')
      const parts = [...info.querySelectorAll('h1, .convo-context')].filter((el) => el.offsetWidth > 1)
      const words = []
      for (const el of parts) {
        const range = document.createRange()
        range.selectNodeContents(el)
        words.push(...range.getClientRects())
      }
      const buttons = [...head.querySelectorAll('button')].map((b) => b.getBoundingClientRect())
      const under = words.some((w) => buttons.some((b) => hits(w, b)))
      const root = document.documentElement.classList
      const bigText = root.contains('text-large') || root.contains('text-larger') || root.contains('text-largest')
      if (under || (bigText && parts.some(splitWord))) head.classList.add('cf-head-wrap')
    }
    check()
    let alive = true
    if (document.fonts?.ready) document.fonts.ready.then(() => { if (alive) check() }).catch(() => {})
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check)
    if (ro) ro.observe(head)
    return () => { alive = false; if (ro) ro.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
