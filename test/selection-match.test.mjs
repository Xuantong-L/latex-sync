import { makeMatcher } from '../editor/selection-match.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const samples = [
  ['within markup', 'Before \\emph{silver film} in air.', { text: 'silver film' }, 'silver film'],
  ['ligatures and wrap', 'Our efficient electrodes are ready.', { text: 'eﬃcient elec-\ntrodes' }, 'efficient electrodes'],
  ['multi-line', 'New \\textbf{oxide}\n\\ce{CaCO3} film.', { text: 'New oxide\nCaCO₃ film' }, 'New \\textbf{oxide}\n\\ce{CaCO3} film'],
  ['math', 'Record $\\alpha$ and $d_{33}$ here.', { text: 'α and d33' }, '$\\alpha$ and $d_{33}$'],
  ['comments', '% not this metal\nsilver metal', { text: 'this metal' }, null],
  ['escaped percent', 'Over 10\\% and \\& signs.', { text: '10% and &' }, '10\\% and \\&'],
  ['reference', 'Earlier studies\\autocite{abc} support this.', { text: 'studies1 support' }, 'studies\\autocite{abc} support'],
  ['same line context', 'High power laser, low power laser.', { text: 'power laser', before: 'low ', after: '.', first: 1 }, 'power laser', 22],
  ['second column', 'A recurring line.\nOther text.\nA recurring line.', { text: 'recurring line', first: 3, last: 3 }, 'recurring line', 32],
  ['ambiguous', 'A recurring line.\nA recurring line.', { text: 'recurring line' }, null],
  ['unknown', 'nothing in source', { text: 'generated chart' }, null],
  ['distant short token', 'abc\n\n\n\n\n\n\nunrelated', { text: 'abc', first: 8 }, 'unrelated', 10, false],
  ['generated number fallback', 'text\n\\ref{tab:sample}\nmore', { text: '34', first: 2 }, '\\ref{tab:sample}', 5, false],
  ['tie fallback', 'film film', { text: 'film', first: 1 }, 'film film', 0, false],
  ['multi-row fallback', 'a\nline two\nline three\nb', { text: 'generated equation', first: 2, last: 3 }, 'line two\nline three', 2, false],
  ['no selection', 'film', { text: '  ', first: 1 }, null]
]
for (const [title, source, input, expected, offset, exact = true] of samples) {
  test(title, () => {
    const hit = makeMatcher(source)(input)
    if (expected === null) return assert.equal(hit, null)
    assert.equal(source.slice(hit.from, hit.to), expected)
    assert.equal(hit.exact, exact)
    if (offset !== undefined) assert.equal(hit.from, offset)
  })
}
