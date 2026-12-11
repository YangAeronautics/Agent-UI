import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

// Exercise the published TSX and its actual registry dependencies without Next or a build.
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
const { AgentChatThread } = require('../registry/blocks/agent-ui/agent-chat-thread.tsx')
const render = (props) => renderToStaticMarkup(React.createElement(AgentChatThread, props))
const message = (id, role, parts) => ({ id, role, parts })

test('assistant renders interleaved text and process parts in their original order', () => {
  const html = render({ messages: [message('turn', 'assistant', [
    { type: 'text', text: 'before' },
    { id: 'tool-1', type: 'tool-call', toolName: 'read', status: 'completed' },
    { type: 'text', text: 'middle' },
    { id: 'tool-2', type: 'tool-call', toolName: 'write', status: 'completed' },
    { type: 'text', text: 'after' },
  ])] })
  const positions = ['before', '读取文件', 'middle', '编辑文件', 'after'].map((text) => html.indexOf(text))
  assert.ok(positions.every((position) => position >= 0))
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b))
  assert.equal((html.match(/data-slot="fx-agent-task-list"/g) ?? []).length, 2)
})

test('running icon wins while streaming; terminal failure and completion show final icons', () => {
  const renderGroup = (parts, streaming = false) => render({ messages: [message('turn', 'assistant', parts)], detail: 'concise', streaming })
  const running = render({ messages: [{ ...message('turn', 'assistant', [{ id: 'tool', type: 'tool-call', toolName: 'read', status: 'running' }]), streaming: true }], detail: 'concise' })
  const completed = renderGroup([{ id: 'tool', type: 'tool-call', toolName: 'read', status: 'completed' }])
  const failed = renderGroup([{ id: 'tool', type: 'tool-call', toolName: 'read', status: 'error' }])
  const mixed = render({ messages: [{ ...message('mixed', 'assistant', [{ id: 'tool', type: 'tool-call', toolName: 'read', status: 'error' }]), streaming: true }], detail: 'concise' })
  assert.match(running, /lucide-loader-circle[^>]*text-glow[^>]*animate-spin/)
  assert.match(completed, /lucide-check[^>]*text-success/)
  assert.match(failed, /lucide-circle-alert[^>]*text-destructive/)
  assert.match(mixed, /lucide-loader-circle[^>]*text-glow[^>]*animate-spin/)
  assert.doesNotMatch(mixed, /lucide-circle-alert[^>]*text-destructive/)
})
test('both roles show attachments and disclosure details independently of thread errors', () => {
  const parts = [
    { type: 'attachment', files: [{ id: 'pic', kind: 'image', name: 'diagram.png', meta: 'image/png' }] },
    { type: 'context-injection', source: 'project', form: 'note', summary: 'Loaded note', waking: true, details: ['unsafe detail'] },
  ]
  const html = render({ messages: [message('1','user',parts), message('2','assistant',parts)], errorBanner: 'connection lost' })
  assert.match(html, /role="alert"[^>]*>connection lost/)
  assert.match(html, /diagram\.png/)
  assert.match(html, /Loaded note/)
  assert.match(html, /收到执行请求/)
})

test('tool approvals render when id exists and only show decision with handler', () => {
  const withHandler = render({ messages: [message('1', 'assistant', [
    { id: 'call', type: 'tool-call', toolName: 'test', status: 'approval-requested', approvalId: 'approval-42', defaultOpen: true },
  ])], onToolDecision: () => {} })
  const withoutId = render({ messages: [message('2', 'assistant', [
    { id: 'call2', type: 'tool-call', toolName: 'test', status: 'approval-requested', defaultOpen: true },
  ])], onToolDecision: () => {} })
  const withoutHandler = render({ messages: [message('3', 'assistant', [
    { id: 'call3', type: 'tool-call', toolName: 'test', status: 'approval-requested', approvalId: 'approval-42', defaultOpen: true },
  ])] })
  assert.match(withHandler, /approval-requested/)
  assert.doesNotMatch(withoutId, /允许一次|允许执行/)
  assert.doesNotMatch(withoutHandler, /允许一次|允许执行/)
})

test('library callbacks keep internal hits actionable and external hits inert', () => {
  const hits = [
    { paperId: 'internal', title: 'Library record' },
    { sourceId: 'external', title: 'External hit' },
  ]
  const renderHits = (onSelectPaper) => render({ messages: [message('1','assistant',[{
    id: 'tool', type: 'tool-call', toolName: 'literature_search', status: 'completed', literatureHits: hits, defaultOpen: true,
  }])], onSelectPaper })
  const interactive = renderHits(() => {})
  assert.match(interactive, /Library record/)
  assert.match(interactive, /External hit/)
  assert.equal(interactive.includes('aria-label="复制回复"'), true)
  const readOnly = renderHits(undefined)
  assert.match(readOnly, /Library record/)
  assert.match(readOnly, /External hit/)
  assert.doesNotMatch(readOnly, /<button[^>]*>\s*(?:<span[^>]*>)*Library record/)
})

test('a large content resize preserves follow intent, scrolling up pauses it, returning to bottom resumes', () => {
  const content = readFileSync(new URL('../registry/ui/message-scroller.tsx', import.meta.url), 'utf8')
  assert.match(content, /followBeforeResizeRef\.current\s*=\s*stickToBottomRef\.current/)
  assert.match(content, /viewportRef\.current\.scrollTop\s*=\s*viewportRef\.current\.scrollHeight/)
  assert.match(content, /followBeforeResizeRef\.current\s*=\s*atBottom/)
})

test('prepending restores the visible row, not total height or the previous bottom', () => {
  const before = [message('first', 'assistant', []), message('visible', 'user', [])]
  const after = [message('older', 'user', []), ...before]
  // Take the actual snapshot boundary out of the rendered tree to drive the two
  // React commit phases with deterministic geometry (SSR has no layout engine).
  let boundary
  function visit(element) {
    if (!React.isValidElement(element)) return
    if (element.type?.prototype?.getSnapshotBeforeUpdate) boundary = element.type
    React.Children.forEach(element.props.children, visit)
  }
  function Probe() { visit(AgentChatThread({ messages: before })); return null }
  renderToStaticMarkup(React.createElement(Probe))
  let documentTop = 190
  let notified = false
  const row = { getBoundingClientRect: () => ({ top: documentTop - viewport.scrollTop, bottom: documentTop + 70 - viewport.scrollTop }) }
  const viewport = {
    scrollTop: 200,
    getBoundingClientRect: () => ({ top: 0 }),
    querySelectorAll: () => [{ getBoundingClientRect: () => ({ bottom: -10 }) }, row],
    contains: node => node === row,
    dispatchEvent: () => { notified = true },
  }
  const instance = new boundary({ messages: after, viewportRef: { current: viewport } })
  const snapshot = instance.getSnapshotBeforeUpdate({ messages: before })
  documentTop += 470
  instance.componentDidUpdate(null, null, snapshot)
  assert.equal(row.getBoundingClientRect().top, -10)
  assert.ok(notified)
  assert.equal(instance.getSnapshotBeforeUpdate({ messages: after }), null)
  assert.equal(instance.getSnapshotBeforeUpdate({ messages: [message('other', 'user', [])] }), null)
})

test('process group identity survives changing categories and the user open state survives completion', () => {
  const source = readFileSync(new URL('../registry/motion/text/agent-task-list.tsx', import.meta.url), 'utf8')
  assert.match(source, /key=\{task\.id \?\? `\$\{task\.title\}-\$\{idx\}`\}/)
  assert.match(source, /const open = manualOpen \?\? !autoCollapsed/)
  assert.doesNotMatch(source, /useEffect\(\(\) => setManualOpen/)
  const thread = readFileSync(new URL('../registry/blocks/agent-ui/agent-chat-thread.tsx', import.meta.url), 'utf8')
  assert.match(thread, /id: `process-\$\{parts\[0\]!\.type === "tool-call" \? parts\[0\]!\.id/)
})

test('history control appears only when the host can load, and disables while loading', () => {
  const props = { messages: [], hasMoreBefore: true }
  assert.doesNotMatch(render(props), /加载更早的消息/)
  assert.match(render({ ...props, onLoadBefore() {} }), /加载更早的消息/)
  assert.match(render({ ...props, onLoadBefore() {}, loadingBefore: true }), /<button[^>]*disabled[^>]*>正在加载历史消息/)
})

test('markdown accepts mixed qualified and bare anchor ids without inherited dictionary keys', () => {
  const { MarkdownView } = require('../registry/ui/markdown-view.tsx')
  const citations = Object.fromEntries(['a','b'].map((id,i) => [id, { id, index: i+1, paperTitle: id, state: 'located' }]))
  const html = renderToStaticMarkup(React.createElement(MarkdownView, { source: '[[cite:werden:anchor/a, b, constructor]]', citations }))
  assert.equal(html.match(/data-state-verification="located"/g)?.length, 2)
  assert.match(html, /citation-badge-pending/)
})

test('empty dock has no pretend voice control', () => {
  const { ResearchMiniComposer } = require('../registry/blocks/agent-ui/research-workbench/research-mini-composer.tsx')
  const html = renderToStaticMarkup(React.createElement(ResearchMiniComposer, {threadOpen:false, onToggleThread() {}}))
  assert.doesNotMatch(html, /research-mini-mic|语音输入/)
})
