import test from 'node:test'
import assert from 'node:assert/strict'
import { libraryViews } from '../registry/blocks/agent-ui/research-workbench/library-contract.ts'
import { filterSentences } from '../registry/blocks/agent-ui/research-workbench/library-filters.ts'

const records = [
  { id:'a', text:'First observation', source:'一号论文', section:'Results', intent:'实验归因' },
  { id:'b', text:'Independent measurement', source:'二号论文', section:'Method', intent:'方法说明' },
]
test('library starts with papers and preserves the agreed four-view order', () => {
  assert.deepEqual(libraryViews.map(v => v.label), ['论文库','图表素材','文字原句','实验指标'])
  assert.deepEqual(libraryViews.map(v => v.id), ['papers','materials','sentences','experiments'])
})
test('sentence search intersects section, intent and case-insensitive text or source', () => {
  assert.deepEqual(filterSentences(records, 'Results','实验归因',' OBSERVATION '), [records[0]])
  assert.deepEqual(filterSentences(records, 'Results','方法说明',''), [])
  assert.deepEqual(filterSentences(records, '', '', '二号'), [records[1]])
})
test('remote semantic hits preserve ranking even without literal matches', () => {
  const ranked = [...records].reverse()
  assert.deepEqual(filterSentences(ranked, '', '', ''), ranked)
  assert.deepEqual(filterSentences([], '', '', '提示'), [])
})
