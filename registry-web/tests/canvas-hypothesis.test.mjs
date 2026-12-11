import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const require = createRequire(import.meta.url)
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/registry/')) {
      const base = fileURLToPath(new URL('../' + specifier.slice(2), import.meta.url))
      const path = ['.tsx', '.ts'].map(ext => base + ext).find(existsSync)
      if (path) return { url: pathToFileURL(path).href, shortCircuit: true }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.includes('/registry/') && /\.tsx?$/.test(url)) {
      const source = ts.transpileModule(readFileSync(new URL(url), 'utf8'), { compilerOptions: {
        module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
      } }).outputText
      return { source, format: 'commonjs', shortCircuit: true }
    }
    return next(url, context)
  },
})

const { CanvasArtifactNode } = require('../registry/ui/canvas-artifact-node.tsx')
const { CanvasProposalCard } = require('../registry/ui/canvas-proposal-card.tsx')

const completeCriteria = { dataset: '长文本检索基准', metric: '召回率', method: '等预算对照' }
const renderNode = (props) => renderToStaticMarkup(React.createElement(CanvasArtifactNode, props))
const renderCard = (props) => renderToStaticMarkup(React.createElement(CanvasProposalCard, props))

test('hypothesis without criteria states it cannot be dispatched, not only by color', () => {
  const html = renderNode({ title: '按头重要性分配误差预算', kind: 'hypothesis', status: 'draft' })
  assert.match(html, /验证标准未填齐 · 暂不可派发/)
  assert.match(html, /data-criteria-ready="false"/)
})

test('filled but unconfirmed criteria still block dispatch until the researcher confirms', () => {
  const html = renderNode({
    title: '按头重要性分配误差预算', kind: 'hypothesis', status: 'draft',
    criteria: completeCriteria, criteriaConfirmed: false,
  })
  assert.match(html, /验证标准待研究者确认 · 暂不可派发/)
  assert.match(html, /data-criteria-ready="false"/)
})

test('confirmed complete criteria unlock dispatch', () => {
  const html = renderNode({
    title: '按头重要性分配误差预算', kind: 'hypothesis', status: 'running',
    criteria: completeCriteria, criteriaConfirmed: true,
  })
  assert.match(html, /验证标准已锁定 · 可派发实验/)
  assert.match(html, /data-criteria-ready="true"/)
})

test('whitespace-only criteria are treated as missing', () => {
  const html = renderNode({
    title: 'x', kind: 'hypothesis', criteria: { dataset: '  ', metric: '', method: '\t' }, criteriaConfirmed: true,
  })
  assert.match(html, /验证标准未填齐 · 暂不可派发/)
})

test('hypothesis origin is carried by text and border style, not color alone', () => {
  const agent = renderNode({ title: 'x', kind: 'hypothesis', origin: 'agent' })
  const user = renderNode({ title: 'x', kind: 'hypothesis', origin: 'user' })
  assert.match(agent, /data-origin="agent"/)
  assert.match(agent, /Agent 提议/)
  assert.match(agent, /border-dashed/)
  assert.match(user, /data-origin="user"/)
  assert.match(user, /研究者手写/)
  assert.doesNotMatch(user, /border-dashed/)
})

test('non-hypothesis nodes never render criteria or origin affordances', () => {
  const html = renderNode({ title: 'x', kind: 'experiment', status: 'ready', criteria: completeCriteria, criteriaConfirmed: true, origin: 'agent' })
  assert.doesNotMatch(html, /canvas-artifact-node-criteria/)
  assert.doesNotMatch(html, /canvas-artifact-node-origin/)
})

test('existing kinds keep their original behavior', () => {
  const html = renderNode({ title: '调研报告', kind: 'survey', status: 'ready', summary: '要点', linkedQuestionCount: 2 })
  assert.match(html, /文献调研/)
  assert.match(html, /关联 2 个问题/)
  const deliverable = renderNode({ title: '论文', kind: 'deliverable', sourceCount: 3 })
  assert.match(deliverable, /溯源 3 个节点/)
})

test('proposal card supports creating a hypothesis with its own accept wording', () => {
  const html = renderCard({
    kind: 'create-hypothesis', title: '按层间信息流定义敏感性',
    summary: '跨层信息量比单层注意力更能预测误差位置', state: 'pending', onAccept() {}, onDismiss() {},
  })
  assert.match(html, /data-kind="create-hypothesis"/)
  assert.match(html, /新建猜想 Idea/)
  assert.match(html, /采纳为猜想/)
  assert.match(html, /忽略/)
})

test('proposal card supports attaching an object', () => {
  const html = renderCard({
    kind: 'attach-object', title: '把 E3 挂到 Q1 v2', summary: '该实验反对 v1 并触发 v2',
    state: 'pending', onAccept() {},
  })
  assert.match(html, /data-kind="attach-object"/)
  assert.match(html, /挂载对象/)
  assert.match(html, /采纳并挂载/)
})

test('existing proposal kinds keep their original wording', () => {
  for (const kind of ['refine-question', 'spawn-question', 'synthesize-deliverable']) {
    const html = renderCard({ kind, title: 't', summary: 's', state: 'pending', onAccept() {} })
    assert.match(html, /采纳并写入画布/)
  }
})

test('decided proposals expose no action buttons', () => {
  const html = renderCard({ kind: 'create-hypothesis', title: 't', summary: 's', state: 'accepted', onAccept() {}, onDismiss() {} })
  assert.match(html, /已写入画布/)
  assert.doesNotMatch(html, /采纳为猜想/)
})
