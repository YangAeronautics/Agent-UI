import assert from 'node:assert/strict'
import test from 'node:test'
import { selectedImportIds } from '../registry/lib/catalog-import-plan.ts'

test('only explicitly selected, changed and eligible entries can be submitted', () => {
  const plan = { items: ['add', 'update', 'unchanged', 'blocked'].map(change => ({ id: change, change })) }
  assert.deepEqual(selectedImportIds(plan, ['blocked', 'add', 'unknown', 'unchanged', 'add']), ['add'])
  assert.deepEqual(selectedImportIds(plan, ['update', 'add']), ['add', 'update'])
  assert.deepEqual(selectedImportIds(plan, []), [])
})
