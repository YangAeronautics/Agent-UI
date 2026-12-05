import assert from 'node:assert/strict'
import test from 'node:test'
import { findTriggerMatch, lookBehind, mapDismissed } from '../registry/lib/token-input-trigger.ts'
import { hasTokenValue, isToken, normalizeValue, offsetOfToken, offsetText, replaceRange } from '../registry/lib/token-input-model.ts'
import { createUndoStack } from '../registry/lib/token-input-undo.ts'

const direct = { char: '' }
const suggest = { ...direct, openOnFocus: true }
const token = { type: 'skill', value: 'review', label: '审查' }

test('empty word recommendations are opt-in and never consume an atomic token', () => {
  for (const text of ['', 'one ', '\uFFFC']) {
    assert.equal(findTriggerMatch(text, 0, [direct]), null)
    assert.deepEqual(findTriggerMatch(text, 0, [suggest]).match, { trigger: '', start: text.length, end: text.length, query: '' })
  }
  assert.deepEqual(findTriggerMatch('\uFFFC机器🧬', 5, [direct]).match, { trigger: '', start: 6, end: 10, query: '机器🧬' })
})

test('explicit mentions and commands retain priority regardless of rule order', () => {
  for (const text of ['@文', '＠文', '/文', '／文']) {
    const rule = '＠@'.includes(text[0]) ? { char: '@' } : { char: '/', boundary: 'start' }
    assert.equal(findTriggerMatch(text, 0, [direct, rule]).rule, 1)
    assert.equal(findTriggerMatch(text, 0, [rule, direct]).rule, 0)
  }
})

test('prefixless query respects phrase, pattern, boundary and lookbehind limits', () => {
  const query = (text, opts) => findTriggerMatch(text, 0, [{ ...direct, ...opts }])?.match.query
  assert.equal(query('one two three'), 'three')
  assert.equal(query('one two three', { spaces: 2 }), 'two three')
  assert.equal(query('one\ntwo three', { spaces: true }), 'two three')
  assert.equal(query('abc9', { pattern: /[a-z]/g }), undefined)
  assert.equal(query('abc abc', { boundary: 'line' }), undefined)
  const rules = [{ ...direct, maxLength: 3 }]
  assert.equal(findTriggerMatch('longword'.slice(-lookBehind(rules)), 4, rules), null)
})

test('escape on an empty search suppresses subsequent typing until replaced', () => {
  const empty = { start: 2, end: 2, trigger: '' }
  const typed = mapDismissed(empty, { start: 2, end: 2 }, 1)
  assert.deepEqual(typed, { ...empty, end: 3 })
  assert.equal(mapDismissed(typed, { start: 2, end: 3 }, 0), null)
})

test('selection replaces only the current search; identity, blur projection and removal are undoable', () => {
  const original = normalizeValue([token, ' draft 新技能'])
  const match = findTriggerMatch(offsetText(original), 0, [direct]).match
  const attached = replaceRange(original, match, [{ ...token, value: 'new', label: '新技能' }])
  assert.equal(hasTokenValue(attached, { ...token, id: 'unrelated' }), true)
  assert.equal(hasTokenValue(attached, { ...token, type: 'mcp' }), false)
  const clean = attached.filter(isToken)
  assert.deepEqual(clean.map(t => t.value), ['review', 'new'])
  const history = createUndoStack(clean, () => undefined)
  const start = offsetOfToken(clean, clean[0].id)
  const removed = replaceRange(clean, { start, end: start + 1 }, [])
  history.record(removed, {})
  assert.deepEqual(removed, [clean[1]])
  assert.deepEqual(history.undo(), clean)
})
