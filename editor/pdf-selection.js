import { makeMatcher } from './selection-match.js'

const elementOf = node => node?.nodeType === 1 ? node : node?.parentElement
const layerOf = node => elementOf(node)?.closest('.textLayer')

// DOM Range is always in reading order, even when the mouse travelled backwards.
// Use text runs, not the mouse location: the release may be outside the line.
function selectionInput(viewer, range) {
  const start = layerOf(range.startContainer), end = layerOf(range.endContainer)
  if (!start || !end || !viewer.contains(start) || !viewer.contains(end)) return null
  const pages = Array.from(viewer.querySelectorAll('.page'))
  const a = pages.indexOf(start.closest('.page')), b = pages.indexOf(end.closest('.page'))
  if (a < 0 || b < a || b - a > 4) return null
  const rows = []
  for (let i = a; i <= b; i++) {
    const page = pages[i]
    const bounds = page.getBoundingClientRect()
    const scale = Number.parseFloat(page.style.getPropertyValue('--scale-factor'))
    if (!scale || !bounds.width) return null
    const layer = page.querySelector('.textLayer')
    if (!layer) return null
    const parts = []
    const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT)
    for (let node; (node = walker.nextNode());) {
      if (!range.intersectsNode(node)) continue
      const cut = document.createRange()
      cut.setStart(node, range.startContainer === node ? range.startOffset : 0)
      cut.setEnd(node, range.endContainer === node ? range.endOffset : node.length)
      if (cut.collapsed) continue
      const rect = cut.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const text = cut.toString()
      if (!text.trim()) continue
      parts.push({ text, rect })
    }
    if (!parts.length) continue
    // TeX generally emits column-major order. For an interleaved text layer,
    // exclude the other column only if both endpoints are in the same column
    // and the actual PDF geometry shows a gutter (including on split lines).
    let runs = parts
    if (a === b && parts.length > 2) {
      const mid = bounds.left + bounds.width / 2
      const side = r => r.right < mid - scale * 2 ? -1 : r.left > mid + scale * 2 ? 1 : 0
      const column = side(parts[0].rect)
      if (column && side(parts.at(-1).rect) === column && parts.some(p => side(p.rect) === -column)) {
        const spans = [...layer.querySelectorAll('span:not(.markedContent)')].map(el => el.getBoundingClientRect())
          .filter(r => r.width > bounds.width * 0.15 && r.height > 0)
        const count = c => spans.filter(r => side(r) === c).length
        if (count(1) >= 2 && count(-1) >= 2 && count(0) * 3 < spans.length) {
          runs = parts.filter(p => side(p.rect) === column)
        }
      }
    }
    for (const { text, rect } of runs) {
      const x = (rect.left - bounds.left) / scale, y = (rect.top + rect.height / 2 - bounds.top) / scale
      const width = rect.width / scale, inset = Math.min(width / 2, 8)
      rows.push({ text, page: i + 1, x, y, width, inset, height: rect.height / scale })
    }
  }
  if (!rows.length) return null
  let text = '', prev
  for (const row of rows) {
    if (prev && (row.page !== prev.page || Math.abs(row.y - prev.y) > Math.max(row.height, prev.height) * .65)) text += '\n'
    else if (prev && row.x - prev.x - prev.width > 1) text += ' '
    text += row.text
    prev = row
  }
  const pre = document.createRange(), post = document.createRange()
  pre.selectNodeContents(start)
  pre.setEnd(range.startContainer, range.startOffset)
  post.selectNodeContents(end)
  post.setStart(range.endContainer, range.endOffset)
  const first = rows[0], last = rows.at(-1)
  return {
    text, before: pre.toString().slice(-120), after: post.toString().slice(0, 120),
    start: { page: first.page, x: first.x + first.inset, y: first.y },
    end: { page: last.page, x: last.x + last.width - last.inset, y: last.y }
  }
}

export function linkPdfSelection({ app, viewer, request, cancelFollow, settings }) {
  let generation = 0, frame = 0, dragging = false, enabled = true
  let marked = false, applied = null, matcher = null, indexed = null
  const sameRange = (a, b) => a && b && a.startContainer === b.startContainer &&
    a.startOffset === b.startOffset && a.endContainer === b.endContainer && a.endOffset === b.endOffset
  function current() {
    const sel = window.getSelection()
    if (!enabled || !sel?.rangeCount || sel.isCollapsed) return null
    const range = sel.getRangeAt(0)
    return viewer.contains(range.commonAncestorContainer) ? range : null
  }
  function reset() {
    generation++
    cancelAnimationFrame(frame)
    applied = null
    if (marked) app.editor.markPdf(null)
    marked = false
  }
  async function apply() {
    const range = current()
    if (!range || dragging || app.closed || !app.sessionId || sameRange(range, applied)) return
    const input = selectionInput(viewer, range)
    if (!input) return
    cancelFollow()
    const ticket = ++generation, rev = app.shownRev, sessionId = app.sessionId
    const source = app.editor.snapshot()
    applied = range.cloneRange()
    const probe = point => request('latex.syncInverse', { sessionId, ...point }, 3500).catch(() => null)
    const { start, end } = input
    const one = start.page === end.page && Math.abs(start.x - end.x) < 1 && Math.abs(start.y - end.y) < 1
    const [first, last] = await Promise.all([probe(start), one ? null : probe(end)])
    if (ticket !== generation || app.closed || app.sessionId !== sessionId || app.shownRev !== rev ||
        source !== app.editor.snapshot() || !sameRange(current(), applied)) return
    // Do not open an included .tex/.bbl or jump into a different document on drag.
    if (first?.thisFile === false || last?.thisFile === false) return
    if (indexed !== source) {
      matcher = makeMatcher(source.toString())
      indexed = source
    }
    const hit = matcher({ ...input, first: first?.line, last: last?.line })
    if (hit) {
      cancelFollow()
      app.editor.markPdf(hit)
      marked = true
    }
  }
  function schedule() {
    if (sameRange(current(), applied)) return
    reset()
    if (!dragging && current()) frame = requestAnimationFrame(() => void apply())
  }
  viewer.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    dragging = true
    reset()
    cancelFollow()
  }, true)
  window.addEventListener('pointerup', () => {
    if (!dragging) return
    dragging = false
    schedule()
  }, true)
  window.addEventListener('pointercancel', () => { dragging = false; reset() }, true)
  window.addEventListener('blur', () => { dragging = false })
  document.addEventListener('selectionchange', schedule)
  viewer.addEventListener('dblclick', reset, true)
  async function configure() {
    enabled = (await settings?.get('selectionSync').catch(() => true)) !== false
    if (!enabled) reset()
    else schedule()
  }
  settings?.onDidChange?.(({ key }) => { if (key === 'selectionSync') void configure() })
  void configure()
  return { reset, dragging: () => enabled && dragging }
}
