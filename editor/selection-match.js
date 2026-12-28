// PDF text -> CodeMirror UTF-16 offsets. All matching stays in this editor frame.
const REF = '\u0001'
const greek = new Map('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega'
  .split(' ').map((name, i) => [name, 'αβγδεζηθικλμνξοπρστυφχψω'[i]]))
const symbols = new Map(Object.entries({
  latex: 'latex', tex: 'tex', pm: '±', times: '×', cdot: '·', ldots: '...', dots: '...',
  rightarrow: '→', to: '→', approx: '≈', leq: '≤', geq: '≥', infty: '∞', aa: 'å',
  ae: 'æ', oe: 'œ', ss: 'ß', textendash: '-', textemdash: '-', textbackslash: '\\'
}))
const skip = /^(?:begin|end|label|documentclass|usepackage|addbibresource|include|input|includegraphics|bibliography|color|textcolor|href|hspace|vspace|pagestyle|setlength|hyphenation|citeauthor)$/
const reference = /^(?:[a-z]*cite[a-z]*|(?:auto|eq|page|name|c|v)?ref)$/i

function fold(s) {
  return s.normalize('NFKD').toLowerCase().replace(/[\s\p{M}\u00ad\u200b-\u200f\ufeff]/gu, '')
    .replace(/[‐‑‒–—−]/g, '-').replace(/[‘’\x60]/g, "'").replace(/[“”]/g, '"')
}

// For literal characters (including compatibility expansions), keep the start
// and end of the original symbol. Hidden arguments cannot be selected as prose.
function projection(source) {
  const starts = [], ends = [], lines = [0], groups = [], stack = []
  let text = ''
  for (let n = source.indexOf('\n'); n !== -1; n = source.indexOf('\n', n + 1)) lines.push(n + 1)
  const emit = (s, from, to) => {
    const value = fold(s)
    text += value
    for (let j = 0; j < value.length; j++) { starts.push(from); ends.push(to) }
  }
  const cmd = /\\([a-zA-Z@]+)\*?(?:[ \t]*\[[^\]\n]*\])*/y
  const arg = /\s*\{(?:[^{}]|\{[^{}]*\})*\}/y
  for (let i = 0; i < source.length;) {
    const at = i
    const ch = source[i++]
    if (ch === '%') {
      i = source.indexOf('\n', i)
      if (i < 0) break
    } else if (ch === '\\') {
      cmd.lastIndex = at
      const token = cmd.exec(source)
      if (!token) {
        if ('%#&_\u0024{}'.includes(source[i])) emit(source[i], at, i + 1)
        i++
        continue
      }
      i = cmd.lastIndex
      const name = token[1], lower = name.toLowerCase()
      const rendered = greek.get(lower) || symbols.get(lower)
      if (rendered) {
        if (source.startsWith('{}', i)) i += 2
        emit(rendered, at, i)
      } else if (skip.test(name) || reference.test(name)) {
        arg.lastIndex = i
        if (arg.test(source)) {
          i = arg.lastIndex
          if (reference.test(name)) emit(REF, at, i)
          else if (name === 'begin' && source.slice(at, i).endsWith('{abstract}')) emit('abstract', at, i)
        }
      } else if (source[i] === '{') {
        stack.push({ at, start: text.length })
        i++
      }
    } else if (ch === '$') {
      if (source[i] === '$') i++
      if (stack.at(-1)?.math) {
        const group = stack.pop()
        groups.push({ ...group, stop: text.length, end: i })
      } else stack.push({ at, start: text.length, math: true })
    } else if (ch === '{') stack.push({ at, start: text.length })
    else if (ch === '}') {
      const group = stack.pop()
      if (group && group.start < text.length) groups.push({ ...group, stop: text.length, end: i })
    } else if (ch === '-' && source[i] === '-') {
      i += source[i + 1] === '-' ? 2 : 1
      emit('-', at, i)
    } else if ((ch === "'" || ch === '\x60') && ch === source[i]) {
      emit('"', at, ++i)
    } else if (!/[\s~^_$&]/.test(ch)) {
      if (source.codePointAt(at) > 0xffff) i++
      emit(source.slice(at, i), at, i)
    }
  }
  return { text, starts, ends, lines, groups }
}

function lineAt(lines, position) {
  let lo = 0, hi = lines.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (lines[mid] <= position) lo = mid + 1
    else hi = mid
  }
  return lo
}

function* occurrences(text, query) {
  if (!query) return
  if (!text.includes(REF) || !/\d/.test(query)) {
    for (let pos = text.indexOf(query); pos !== -1; pos = text.indexOf(query, pos + 1)) yield [pos, pos + query.length]
    return
  }
  // Only generated reference tokens may consume a run of citation numbers.
  const number = /\[\d+(?:[,\-;]\d+)*\]|\(\d+(?:[,\-;]\d+)*\)|\d+(?:[,\-;]\d+)*/y
  const prefix = query.split(/[\d[(]/, 1)[0]
  for (let pos = 0; pos < text.length; pos++) {
    if (prefix) {
      pos = text.indexOf(prefix, pos)
      if (pos < 0) break
    }
    let i = pos + prefix.length, j = prefix.length
    while (j < query.length && i < text.length) {
      if (text[i] === REF) {
        number.lastIndex = j
        if (!number.test(query)) break
        j = number.lastIndex
      } else if (text[i] === query[j]) j++
      else break
      i++
    }
    if (j === query.length && (text[pos] !== REF || i > pos + 1)) yield [pos, i]
  }
}

function bestRange(index, query, left, right, startLine, endLine) {
  const { text, starts, ends, groups, lines } = index
  let best = null, second = -Infinity
  for (const [i, j] of occurrences(text, query)) {
    let a = 0, b = 0
    while (a < left.length && left.at(-1 - a) === text[i - a - 1]) a++
    while (b < right.length && right[b] === text[j + b]) b++
    const first = lineAt(lines, starts[i]), last = lineAt(lines, ends[j - 1] - 1)
    const d1 = startLine ? Math.abs(first - startLine) : 0
    const d2 = endLine ? Math.abs(last - endLine) : 0
    const context = Math.min(42, a) + Math.min(42, b)
    // A long unique phrase can be far from the mark, e.g. \title and \maketitle.
    if (query.length < 8 && context < 5 && (d1 > 3 || d2 > 3 || (query.length < 5 && !startLine && !endLine))) continue
    const proximity = (d) => d === 0 ? 18 : Math.max(0, 12 - d * 2)
    const score = context + (startLine ? proximity(d1) : 0) + (endLine ? proximity(d2) : 0)
    if (!best || score > best.score) {
      if (best) second = best.score
      best = { i, j, score }
    } else second = Math.max(second, score)
  }
  if (!best || best.score - second < 3) return null
  const { i, j } = best
  let from = starts[i], to = ends[j - 1]
  // Include a complete formatting command when the range crosses its boundary.
  for (const g of groups) {
    if (i === g.start && j > g.stop) from = Math.min(from, g.at)
    if (j === g.stop && i < g.start) to = Math.max(to, g.end)
  }
  return { from, to, exact: true }
}

// Construct once per source revision. Nothing is written to disk or to the clipboard.
export function makeMatcher(source) {
  const index = projection(source)
  const lines = index.lines
  const valid = n => Number.isInteger(n) && n > 0 && n <= lines.length
  return ({ text, before = '', after = '', first, last }) => {
    const start = valid(first) ? first : 0, end = valid(last) ? last : 0
    if (!text.trim()) return null
    if (text.length <= 16000) {
      const left = fold(before.slice(-120)), right = fold(after.slice(0, 120))
      const queries = new Set([fold(text), fold(text.replace(/(\p{L})[-‐]\s+(?=\p{L})/gu, '$1'))])
      for (const query of queries) {
        const range = bestRange(index, query, left, right, start, end)
        if (range) return range
      }
    }
    if (!start && !end) return null
    // A generated equation or an ambiguous match: mark only the proven row(s).
    const line = start || end
    const finalLine = end >= line && end - line < 10 ? end : line
    const from = lines[line - 1], to = finalLine < lines.length ? lines[finalLine] - 1 : source.length
    if (to <= from || /^\s*(?:%|$|\\end\{document\})/.test(source.slice(from, to))) return null
    return { from, to, exact: false }
  }
}
