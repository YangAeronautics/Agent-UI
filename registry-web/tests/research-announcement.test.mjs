import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { JSDOM } from 'jsdom'
import ts from 'typescript'

const require = createRequire(import.meta.url)
registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith('@/registry/')
      ? new URL('../' + specifier.slice(2), import.meta.url)
      : (specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.includes('/registry/')
        ? new URL(specifier, context.parentURL)
        : null
    if (base) {
      const p = ['.tsx', '.ts'].map((e) => fileURLToPath(new URL(base.href + e))).find(existsSync)
      if (p) return { url: pathToFileURL(p).href, shortCircuit: true }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.includes('/registry/') && /\.tsx?$/.test(url)) {
      return {
        source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
          compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
        }).outputText,
        format: 'commonjs',
        shortCircuit: true,
      }
    }
    return next(url, context)
  },
})

const announcement = require('../registry/lib/research-announcement.ts')

// Components (and their Radix primitives) must be required AFTER a JSDOM window exists:
// @radix-ui/react-use-layout-effect decides `window.document ? useLayoutEffect : noop`
// at module-init time, and Portal only mounts after its layout effect runs.
let componentModules
function loadComponents() {
  if (!componentModules) {
    componentModules = {
      ...require('../registry/blocks/agent-ui/announcement-center/announcement-center.tsx'),
      ...require('../registry/blocks/agent-ui/research-workbench/research-topbar.tsx'),
    }
  }
  return componentModules
}
let ResearchAnnouncementCenter
let ResearchTopbar

const {
  RESEARCH_ANNOUNCEMENT_CHANNEL_LABELS,
  RESEARCH_ANNOUNCEMENT_STORAGE_KEY,
  countUnreadAnnouncements,
  createStaticResearchAnnouncementSource,
  formatAnnouncementDate,
  getUnreadAnnouncementIds,
  localResearchAnnouncementSource,
  localResearchAnnouncements,
  normalizeResearchAnnouncements,
  parseReadAnnouncementIds,
  parseResearchAnnouncementFeed,
  readAnnouncementReadIds,
  safeAnnouncementUrl,
  sampleResearchAnnouncements,
  serializeReadAnnouncementIds,
  writeAnnouncementReadIds,
} = announcement

const STORAGE_KEY = 'werden.test.announcements.read'

function makeItems() {
  return [
    { id: 'a-recent', type: 'announcement', title: '较新的公告', summary: '摘要 A', publishedAt: '2026-12-20' },
    {
      id: 'r-pinned',
      type: 'release',
      title: '置顶版本更新',
      summary: '摘要 B',
      body: '第一段\n第二段',
      publishedAt: '2026-12-01',
      pinned: true,
    },
    { id: 'l-link', type: 'link', title: '外部链接', publishedAt: '2026-12-24', url: 'https://example.com/docs' },
  ]
}

async function flush() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

function mount(t) {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  })
  const globals = {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element,
    Node: dom.window.Node,
    NodeFilter: dom.window.NodeFilter,
    HTMLInputElement: dom.window.HTMLInputElement,
    CustomEvent: dom.window.CustomEvent,
    Event: dom.window.Event,
    MouseEvent: dom.window.MouseEvent,
    KeyboardEvent: dom.window.KeyboardEvent,
    MutationObserver: dom.window.MutationObserver,
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
    cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }),
    IS_REACT_ACT_ENVIRONMENT: true,
  }
  const previous = Object.entries(globals).map(([key, value]) => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
    return [key, descriptor]
  })
  ;({ ResearchAnnouncementCenter, ResearchTopbar } = loadComponents())
  const root = createRoot(dom.window.document.getElementById('root'))
  let unmounted = false
  t.after(async () => {
    if (!unmounted) await act(async () => root.unmount())
    dom.window.close()
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  return {
    root,
    document: dom.window.document,
    window: dom.window,
    async unmount() {
      unmounted = true
      await act(async () => root.unmount())
    },
  }
}

// ---------------------------------------------------------------- pure helpers

test('normalizeResearchAnnouncements pins first, sorts by date, dedupes, drops invalid entries and unsafe links', () => {
  const raw = [
    ...makeItems(),
    { id: 'a-recent', type: 'announcement', title: '重复 id 丢弃', publishedAt: '2026-12-25' },
    { id: 'bad-type', type: 'ad', title: '未知类型', publishedAt: '2026-12-25' },
    { id: 'bad-date', type: 'announcement', title: '无效日期', publishedAt: 'not-a-date' },
    { id: 'no-title', type: 'announcement', title: '   ', publishedAt: '2026-12-25' },
    { id: 'js-url', type: 'link', title: '危险链接', publishedAt: '2026-12-19', url: 'javascript:alert(1)' },
    { id: 'data-url', type: 'link', title: 'data 链接', publishedAt: '2026-12-18', url: 'data:text/html,<script>1</script>' },
    { id: 'file-url', type: 'link', title: '本地文件链接', publishedAt: '2026-12-17', url: 'file:///etc/passwd' },
    { id: 'ok-url', type: 'link', title: '正常链接', publishedAt: '2026-12-16', url: '  https://example.com/a  ' },
    null,
    42,
  ]
  const normalized = normalizeResearchAnnouncements(raw)
  assert.deepEqual(
    normalized.map((item) => item.id),
    ['r-pinned', 'l-link', 'a-recent', 'js-url', 'data-url', 'file-url', 'ok-url']
  )
  assert.equal(normalized[0].pinned, true)
  assert.equal(normalized[0].body, '第一段\n第二段')
  for (const item of normalized) {
    if (['js-url', 'data-url', 'file-url'].includes(item.id)) assert.equal(item.url, undefined, `${item.id} keeps no unsafe url`)
    assert.equal(item.title.includes('  ') || item.title.trim() !== item.title, false)
  }
  assert.equal(normalized.find((item) => item.id === 'ok-url').url, 'https://example.com/a')
  assert.equal(normalizeResearchAnnouncements('not an array').length, 0)
  // Input must not be mutated.
  assert.equal(raw[0].id, 'a-recent')
  assert.equal(raw[0].pinned, undefined)
})

test('safeAnnouncementUrl only accepts http(s)', () => {
  assert.equal(safeAnnouncementUrl('https://example.com/x'), 'https://example.com/x')
  assert.equal(safeAnnouncementUrl('http://example.com'), 'http://example.com')
  for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'file:///c:/x', 'mailto:a@b.c', '/relative', '', '   ', undefined, null, 5]) {
    assert.equal(safeAnnouncementUrl(bad), null)
  }
})

test('formatAnnouncementDate keeps ISO calendar dates and normalizes timestamps', () => {
  assert.equal(formatAnnouncementDate('2026-12-25'), '2026-12-25')
  assert.equal(formatAnnouncementDate('2026-12-25T23:30:00+08:00'), '2026-12-25')
  assert.equal(formatAnnouncementDate('2026-07-04T12:00:00Z'), '2026-07-04')
  assert.equal(formatAnnouncementDate(''), '')
  assert.equal(formatAnnouncementDate('not-a-date'), '')
  assert.equal(formatAnnouncementDate('2026-13-40'), '')
})

test('read-id helpers round-trip, dedupe and tolerate bad storage', () => {
  assert.deepEqual(parseReadAnnouncementIds(serializeReadAnnouncementIds(['b', 'a', 'b', '', 7])), ['a', 'b'])
  assert.deepEqual(parseReadAnnouncementIds('{"not":"array"}'), [])
  assert.deepEqual(parseReadAnnouncementIds('{bad json'), [])
  assert.deepEqual(parseReadAnnouncementIds(null), [])

  const store = new Map()
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  }
  writeAnnouncementReadIds(storage, STORAGE_KEY, ['x', 'x', 'y'])
  assert.deepEqual(readAnnouncementReadIds(storage, STORAGE_KEY), ['x', 'y'])
  assert.equal(store.get(STORAGE_KEY), '["x","y"]')

  const broken = {
    getItem() {
      throw new Error('denied')
    },
    setItem() {
      throw new Error('quota')
    },
  }
  assert.deepEqual(readAnnouncementReadIds(broken, STORAGE_KEY), [])
  assert.doesNotThrow(() => writeAnnouncementReadIds(broken, STORAGE_KEY, ['a']))
  assert.deepEqual(readAnnouncementReadIds(null, STORAGE_KEY), [])
  assert.doesNotThrow(() => writeAnnouncementReadIds(undefined, STORAGE_KEY, ['a']))

  const items = makeItems()
  assert.equal(countUnreadAnnouncements(items, ['a-recent']), 2)
  assert.deepEqual(getUnreadAnnouncementIds(items, ['a-recent']), ['r-pinned', 'l-link'])
  assert.equal(countUnreadAnnouncements(items, ['a-recent', 'r-pinned', 'l-link']), 0)
})

test('local announcement source stays empty (no fabricated launch content) and samples are explicitly marked', async () => {
  assert.equal(localResearchAnnouncements.length, 0)
  assert.deepEqual(await localResearchAnnouncementSource.load(), [])
  assert.equal(localResearchAnnouncementSource.id, 'local')

  assert.ok(sampleResearchAnnouncements.length >= 3, 'samples cover several states for gallery/tests')
  for (const sample of sampleResearchAnnouncements) {
    assert.ok(sample.id.startsWith('sample-'), `${sample.id} is clearly marked as sample`)
    if (sample.url) assert.ok(safeAnnouncementUrl(sample.url), `${sample.id} url is safe`)
  }
  assert.deepEqual(
    [...new Set(sampleResearchAnnouncements.map((item) => item.type))].sort(),
    ['announcement', 'link', 'release']
  )
  assert.equal(normalizeResearchAnnouncements(sampleResearchAnnouncements).length, sampleResearchAnnouncements.length)
  assert.equal(sampleResearchAnnouncements[0].pinned, true)
})

test('channel labels, channel normalization and parseResearchAnnouncementFeed', () => {
  assert.deepEqual(RESEARCH_ANNOUNCEMENT_CHANNEL_LABELS, { stable: 'Stable', next: 'Next' })
  const normalized = normalizeResearchAnnouncements([
    { id: 'stable', type: 'release', channel: 'stable', version: ' 0.1.0-r5 ', title: 'Stable', publishedAt: '2026-12-22' },
    { id: 'next', type: 'release', channel: 'next', version: '0.2.0-next.1', title: 'Next', publishedAt: '2026-12-21' },
    { id: 'unknown', type: 'release', channel: 'beta', title: '未知通道', publishedAt: '2026-12-20' },
    { id: 'none', type: 'announcement', version: '   ', title: '普通公告', publishedAt: '2026-12-19' },
  ])
  assert.equal(normalized.find((item) => item.id === 'stable').channel, 'stable')
  assert.equal(normalized.find((item) => item.id === 'stable').version, '0.1.0-r5')
  assert.equal(normalized.find((item) => item.id === 'next').channel, 'next')
  assert.equal(normalized.find((item) => item.id === 'next').version, '0.2.0-next.1')
  // Unknown channels are dropped from the item, but the announcement itself is kept.
  assert.equal(Object.hasOwn(normalized.find((item) => item.id === 'unknown'), 'channel'), false)
  assert.equal(Object.hasOwn(normalized.find((item) => item.id === 'none'), 'channel'), false)
  // Blank or absent version is omitted from the normalized item.
  assert.equal(Object.hasOwn(normalized.find((item) => item.id === 'unknown'), 'version'), false)
  assert.equal(Object.hasOwn(normalized.find((item) => item.id === 'none'), 'version'), false)

  assert.equal(parseResearchAnnouncementFeed([]).length, 0)
  assert.equal(parseResearchAnnouncementFeed({ schemaVersion: 1, items: [] }).length, 0)
  assert.equal(parseResearchAnnouncementFeed({ version: 1, items: [] }).length, 0)
  // Envelope metadata (schemaVersion/channels) and optional per-item channel/version are accepted.
  const envelope = parseResearchAnnouncementFeed({
    schemaVersion: 1,
    kind: 'werden-research-announcements',
    channels: { stable: { latestTag: 'v0.1.0-r5' }, next: null },
    items: [
      {
        id: 'release-v0.1.0-r5',
        type: 'release',
        channel: 'stable',
        version: '0.1.0-r5',
        title: 'v0.1.0-r5',
        publishedAt: '2026-12-24T09:35:58Z',
        url: 'https://github.com/YangAeronautics/Werden-Science/releases/tag/v0.1.0-r5',
        pinned: true,
      },
    ],
  })
  assert.equal(envelope.length, 1)
  assert.equal(envelope[0].channel, 'stable')
  assert.equal(envelope[0].version, '0.1.0-r5')
  assert.equal(envelope[0].pinned, true)
  assert.deepEqual(
    parseResearchAnnouncementFeed({ items: makeItems() }).map((item) => item.id),
    ['r-pinned', 'l-link', 'a-recent']
  )
  assert.deepEqual(
    parseResearchAnnouncementFeed(makeItems()).map((item) => item.id),
    ['r-pinned', 'l-link', 'a-recent']
  )
  for (const bad of [null, undefined, 'items', 42, {}, { items: 'not-an-array' }, { items: null }]) {
    assert.throws(() => parseResearchAnnouncementFeed(bad), /invalid announcement feed/)
  }
})

test('channel badges render Stable / Next and rows without a channel stay unchanged', async (t) => {
  const { root, document } = mount(t)
  const items = [
    { id: 'rel-stable', type: 'release', channel: 'stable', version: '0.1.0-r5', title: '稳定版', publishedAt: '2026-12-22' },
    { id: 'rel-next', type: 'release', channel: 'next', version: '0.2.0-next.1', title: '预览版', publishedAt: '2026-12-21' },
    { id: 'rel-bad', type: 'release', channel: 'beta', title: '未知通道', publishedAt: '2026-12-20' },
    { id: 'ann-plain', type: 'announcement', title: '普通公告', publishedAt: '2026-12-19' },
  ]
  await act(async () => root.render(React.createElement(ResearchAnnouncementCenter, { items, storageKey: null })))
  await flush()
  await act(async () => document.querySelector('[data-slot="announcement-trigger"]').click())
  const rows = [...document.querySelectorAll('[data-slot="announcement-item"]')]
  assert.deepEqual(rows.map((row) => row.getAttribute('data-type')), ['release', 'release', 'release', 'announcement'])
  assert.equal(rows[0].getAttribute('data-version'), '0.1.0-r5')
  assert.equal(rows[1].getAttribute('data-version'), '0.2.0-next.1')
  assert.equal(rows[2].getAttribute('data-version'), null)
  const stable = rows[0].querySelector('[data-slot="announcement-item-channel"]')
  assert.equal(stable.textContent, 'Stable')
  assert.equal(stable.getAttribute('data-channel'), 'stable')
  assert.match(stable.className, /bg-success/)
  const next = rows[1].querySelector('[data-slot="announcement-item-channel"]')
  assert.equal(next.textContent, 'Next')
  assert.equal(next.getAttribute('data-channel'), 'next')
  assert.match(next.className, /bg-warning/)
  assert.equal(rows[2].querySelector('[data-slot="announcement-item-channel"]'), null)
  assert.equal(rows[3].querySelector('[data-slot="announcement-item-channel"]'), null)
})

// ------------------------------------------------------------- component (DOM)

test('unread dot, panel, sorting, expand, mark-all-read, close and localStorage persistence', async (t) => {
  const { root, document, window } = mount(t)
  const items = makeItems()
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { items, storageKey: STORAGE_KEY }))
  )
  await flush()

  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  assert.ok(trigger, 'bell trigger is rendered')
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新，3 条未读')
  assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog')
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.ok(trigger.querySelector('[data-slot="announcement-unread-dot"]'), 'unread dot shows before opening')
  assert.equal(window.localStorage.getItem(STORAGE_KEY), null)
  assert.equal(document.querySelector('[data-slot="announcement-panel"]'), null, 'panel stays closed until clicked')

  await act(async () => trigger.click())
  const panel = document.querySelector('[data-slot="announcement-panel"]')
  assert.ok(panel, 'clicking the bell opens the panel')
  assert.equal(trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(panel.getAttribute('role'), 'dialog')
  const headingId = panel.getAttribute('aria-labelledby')
  assert.ok(headingId)
  assert.equal(document.getElementById(headingId).textContent, '公告与版本更新')
  assert.equal(panel.querySelector('[data-slot="announcement-summary"]').textContent, '3 条未读 · 共 3 条')
  assert.match(panel.className, /w-\[min\(22rem,calc\(100vw-1rem\)\)\]/)
  assert.match(panel.className, /max-w-\[calc\(100vw-1rem\)\]/)

  const rows = [...panel.querySelectorAll('[data-slot="announcement-item"]')]
  // Pinned first, then publishedAt descending: release (pinned) → link (12-24) → announcement (12-20).
  assert.deepEqual(rows.map((row) => row.getAttribute('data-type')), ['release', 'link', 'announcement'])
  assert.equal(rows[0].getAttribute('data-pinned'), 'true')
  assert.equal(rows[0].getAttribute('data-unread'), 'true')
  assert.ok(rows[0].querySelector('[data-slot="announcement-item-pinned"]'))
  assert.match(rows[0].textContent, /置顶/)
  assert.match(rows[0].textContent, /版本更新/)
  assert.match(rows[1].textContent, /链接/)
  assert.match(rows[2].textContent, /公告/)
  assert.match(rows[0].querySelector('[data-slot="announcement-item-date"]').textContent, /2026-12-01/)
  assert.equal(rows[0].querySelector('[data-slot="announcement-item-date"]').getAttribute('datetime'), '2026-12-01')

  // Expand a body item → marks it read, exposes aria-expanded / aria-controls.
  const bodyTrigger = rows[0].querySelector('[data-slot="announcement-item-trigger"]')
  assert.equal(bodyTrigger.getAttribute('aria-expanded'), 'false')
  await act(async () => bodyTrigger.click())
  assert.equal(bodyTrigger.getAttribute('aria-expanded'), 'true')
  const bodyId = bodyTrigger.getAttribute('aria-controls')
  assert.ok(bodyId)
  const body = document.getElementById(bodyId)
  assert.ok(body, 'expanded body region is rendered and referenced by aria-controls')
  assert.equal(body.getAttribute('data-slot'), 'announcement-item-body')
  assert.match(body.textContent, /第一段/)
  assert.equal(rows[0].getAttribute('data-unread'), 'false')
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新，2 条未读')
  assert.equal(panel.querySelector('[data-slot="announcement-summary"]').textContent, '2 条未读 · 共 3 条')
  assert.deepEqual(JSON.parse(window.localStorage.getItem(STORAGE_KEY)), ['r-pinned'])

  // Collapsing keeps the item read.
  await act(async () => bodyTrigger.click())
  assert.equal(bodyTrigger.getAttribute('aria-expanded'), 'false')
  assert.equal(document.getElementById(bodyId), null)

  // Mark all read → dot disappears, label drops the count, button disables, storage updated.
  const markAll = panel.querySelector('[data-slot="announcement-mark-all-read"]')
  assert.equal(markAll.disabled, false)
  await act(async () => markAll.click())
  assert.equal(trigger.querySelector('[data-slot="announcement-unread-dot"]'), null)
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新')
  assert.equal(markAll.disabled, true)
  assert.equal(panel.querySelector('[data-slot="announcement-summary"]').textContent, '共 3 条 · 全部已读')
  assert.deepEqual(JSON.parse(window.localStorage.getItem(STORAGE_KEY)), ['a-recent', 'l-link', 'r-pinned'])
  for (const row of rows) assert.equal(row.getAttribute('data-unread'), 'false')

  // Close button closes the dialog and returns focus to the bell.
  await act(async () => panel.querySelector('[data-slot="announcement-close"]').click())
  assert.equal(document.querySelector('[data-slot="announcement-panel"]'), null)
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(document.activeElement, trigger)

  // Remount with the same storage key → read state is restored from localStorage.
  await act(async () => root.render(null))
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { items, storageKey: STORAGE_KEY }))
  )
  await flush()
  const trigger2 = document.querySelector('[data-slot="announcement-trigger"]')
  assert.equal(trigger2.getAttribute('aria-label'), '公告与版本更新')
  assert.equal(trigger2.querySelector('[data-slot="announcement-unread-dot"]'), null)
  await act(async () => trigger2.click())
  const panel2 = document.querySelector('[data-slot="announcement-panel"]')
  assert.equal(panel2.querySelector('[data-slot="announcement-summary"]').textContent, '共 3 条 · 全部已读')
  assert.equal(panel2.querySelector('[data-slot="announcement-mark-all-read"]').disabled, true)
  assert.equal([...panel2.querySelectorAll('[data-slot="announcement-item"]')].every((row) => row.getAttribute('data-unread') === 'false'), true)
})

test('link items and unsafe urls: host callback first, then window.open(_blank, noopener,noreferrer)', async (t) => {
  const { root, document, window } = mount(t)
  const opened = []
  window.open = (...args) => {
    opened.push(args)
    return null
  }
  const items = [
    { id: 'link-host', type: 'link', title: '宿主打开', publishedAt: '2026-12-24', url: 'https://example.com/docs' },
    { id: 'link-default', type: 'link', title: '系统浏览器打开', publishedAt: '2026-12-23', url: 'https://example.com/other' },
    { id: 'link-unsafe', type: 'link', title: '危险链接被清洗', publishedAt: '2026-12-22', url: 'javascript:alert(1)' },
  ]
  const hostOpened = []
  await act(async () =>
    root.render(
      React.createElement(ResearchAnnouncementCenter, {
        items,
        storageKey: STORAGE_KEY,
        source: undefined,
        onOpenLink: (url) => hostOpened.push(url),
      })
    )
  )
  await flush()
  // With onOpenLink provided, window.open is not called.
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  await act(async () => trigger.click())
  let rows = [...document.querySelectorAll('[data-slot="announcement-item"]')]
  await act(async () => rows[0].querySelector('[data-slot="announcement-item-trigger"]').click())
  assert.deepEqual(hostOpened, ['https://example.com/docs'])
  assert.equal(rows[0].getAttribute('data-unread'), 'false')
  assert.equal(opened.length, 0)

  // Unsafe URL was stripped during normalization → activation marks read but opens nothing.
  await act(async () => rows[2].querySelector('[data-slot="announcement-item-trigger"]').click())
  assert.deepEqual(hostOpened, ['https://example.com/docs'])
  assert.equal(opened.length, 0)
  assert.equal(rows[2].getAttribute('data-unread'), 'false')

  // Without onOpenLink the component falls back to window.open with safe parameters.
  await act(async () =>
    root.render(
      React.createElement(ResearchAnnouncementCenter, { items, storageKey: STORAGE_KEY })
    )
  )
  await flush()
  const trigger2 = document.querySelector('[data-slot="announcement-trigger"]')
  if (!document.querySelector('[data-slot="announcement-panel"]')) {
    await act(async () => trigger2.click())
  }
  rows = [...document.querySelectorAll('[data-slot="announcement-item"]')]
  await act(async () => rows[1].querySelector('[data-slot="announcement-item-trigger"]').click())
  assert.deepEqual(opened, [['https://example.com/other', '_blank', 'noopener,noreferrer']])
})

test('empty local source shows the empty state, closed-by-default panel and vendor-neutral helper text', async (t) => {
  const { root, document } = mount(t)
  await act(async () => root.render(React.createElement(ResearchAnnouncementCenter, { storageKey: STORAGE_KEY })))
  await flush()
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新')
  assert.equal(trigger.querySelector('[data-slot="announcement-unread-dot"]'), null)
  await act(async () => trigger.click())
  const panel = document.querySelector('[data-slot="announcement-panel"]')
  const empty = panel.querySelector('[data-slot="announcement-empty"]')
  assert.ok(empty)
  assert.match(empty.textContent, /暂无公告/)
  assert.match(empty.textContent, /有新公告或版本更新时会显示在这里/)
  assert.equal(panel.querySelector('[data-slot="announcement-summary"]').textContent, '暂无公告与更新')
  assert.equal(panel.querySelector('[data-slot="announcement-list"]'), null)
  assert.equal(panel.querySelector('[data-slot="announcement-mark-all-read"]').disabled, true)
  assert.equal(
    panel.querySelector('[data-slot="announcement-footer"]'),
    null,
    'empty state does not show the read-state footer'
  )
})

test('async source: loading skeleton, then loaded list; failure shows alert and retry recovers', async (t) => {
  const { root, document } = mount(t)
  const items = makeItems()
  let resolveLoad
  const pendingSource = {
    id: 'pending-test',
    load: () =>
      new Promise((resolve) => {
        resolveLoad = resolve
      }),
  }
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { source: pendingSource, storageKey: STORAGE_KEY }))
  )
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  await act(async () => trigger.click())
  let panel = document.querySelector('[data-slot="announcement-panel"]')
  let loading = panel.querySelector('[data-slot="announcement-loading"]')
  assert.ok(loading, 'pending loader shows loading skeleton')
  assert.equal(loading.getAttribute('role'), 'status')
  assert.match(loading.textContent, /正在加载公告/)
  assert.equal(panel.querySelector('[data-slot="announcement-summary"]').textContent, '正在加载…')
  assert.equal(trigger.querySelector('[data-slot="announcement-unread-dot"]'), null)

  await act(async () => {
    resolveLoad(items)
    await Promise.resolve()
  })
  await flush()
  panel = document.querySelector('[data-slot="announcement-panel"]')
  assert.equal(panel.querySelector('[data-slot="announcement-loading"]'), null)
  assert.equal(panel.querySelectorAll('[data-slot="announcement-item"]').length, 3)
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新，3 条未读')
  assert.ok(trigger.querySelector('[data-slot="announcement-unread-dot"]'))

  // Flaky source: first call rejects, retry resolves.
  let calls = 0
  const flakySource = {
    id: 'flaky-test',
    load: () => {
      calls += 1
      return calls === 1 ? Promise.reject(new Error('network down')) : Promise.resolve(items)
    },
  }
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { source: flakySource, storageKey: STORAGE_KEY }))
  )
  await flush()
  panel = document.querySelector('[data-slot="announcement-panel"]')
  const error = panel.querySelector('[data-slot="announcement-error"]')
  assert.ok(error, 'rejected loader shows error state')
  assert.equal(error.getAttribute('role'), 'alert')
  assert.match(error.textContent, /公告加载失败/)
  assert.equal(panel.querySelector('[data-slot="announcement-summary"]').textContent, '加载失败')
  assert.equal(calls, 1)

  const retry = panel.querySelector('[data-slot="announcement-retry"]')
  await act(async () => retry.click())
  await flush()
  panel = document.querySelector('[data-slot="announcement-panel"]')
  assert.equal(calls, 2)
  assert.equal(panel.querySelector('[data-slot="announcement-error"]'), null)
  assert.equal(panel.querySelectorAll('[data-slot="announcement-item"]').length, 3)
})

test('invalid loader payload is treated as an error, and controlled items skip loading entirely', async (t) => {
  const { root, document } = mount(t)
  const badSource = { id: 'bad', load: async () => ({ not: 'an array' }) }
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { source: badSource, storageKey: STORAGE_KEY }))
  )
  await flush()
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  await act(async () => trigger.click())
  const panel = document.querySelector('[data-slot="announcement-panel"]')
  assert.ok(panel.querySelector('[data-slot="announcement-error"]'))
  assert.ok(
    panel.querySelector('[data-slot="announcement-refresh"]'),
    'source-based feed exposes a manual refresh button in the error state'
  )

  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { items: makeItems(), storageKey: STORAGE_KEY }))
  )
  await flush()
  assert.equal(panel.querySelector('[data-slot="announcement-error"]'), null)
  assert.equal(panel.querySelectorAll('[data-slot="announcement-item"]').length, 3)
  assert.equal(panel.querySelector('[data-slot="announcement-loading"]'), null)
  assert.equal(
    panel.querySelector('[data-slot="announcement-refresh"]'),
    null,
    'controlled items hide the refresh button'
  )
})

test('static JSON source fetches same-origin with an AbortSignal, parses a manifest and surfaces failures', async () => {
  const calls = []
  const source = createStaticResearchAnnouncementSource({
    url: '/werden/api/announcements',
    id: 'werden-static',
    fetchImpl: async (url, init) => {
      calls.push({ url, init })
      return Response.json({
        version: 1,
        items: [
          { id: 's-next', type: 'release', channel: 'next', title: '预览版', publishedAt: '2026-12-24' },
          { id: 's-link', type: 'link', title: '文档', publishedAt: '2026-12-23', url: 'https://example.com/docs' },
        ],
      })
    },
  })
  assert.equal(source.id, 'werden-static')
  const controller = new AbortController()
  const loaded = await source.load(controller.signal)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/werden/api/announcements')
  assert.equal(calls[0].init.credentials, 'same-origin')
  assert.equal(calls[0].init.cache, 'no-store')
  assert.equal(calls[0].init.headers.Accept, 'application/json')
  assert.equal(calls[0].init.signal, controller.signal)
  assert.deepEqual(loaded.map((item) => item.id), ['s-next', 's-link'])
  assert.equal(loaded[0].channel, 'next')

  const defaultId = createStaticResearchAnnouncementSource({ url: '/x', fetchImpl: async () => Response.json([]) })
  assert.equal(defaultId.id, 'static-json')
  assert.deepEqual(await defaultId.load(), [])

  const notFound = createStaticResearchAnnouncementSource({
    url: '/x',
    fetchImpl: async () => new Response('{}', { status: 404 }),
  })
  await assert.rejects(notFound.load(), /404/)
  const badJson = createStaticResearchAnnouncementSource({
    url: '/x',
    fetchImpl: async () => new Response('not json', { status: 200 }),
  })
  await assert.rejects(badJson.load())
  const badShape = createStaticResearchAnnouncementSource({
    url: '/x',
    fetchImpl: async () => Response.json({ items: 'nope' }),
  })
  await assert.rejects(badShape.load(), /invalid announcement feed/)
})

test('static JSON source drives the panel: loading skeleton → parsed rows with channel badges → error state', async (t) => {
  const { root, document } = mount(t)
  const manifest = {
    version: 1,
    items: [
      { id: 'rel-next', type: 'release', channel: 'next', title: 'Next 版本', publishedAt: '2026-12-24' },
      { id: 'rel-stable', type: 'release', channel: 'stable', title: 'Stable 版本', publishedAt: '2026-12-23' },
    ],
  }
  let resolveFetch
  const source = createStaticResearchAnnouncementSource({
    url: '/werden/api/announcements',
    fetchImpl: () => new Promise((resolve) => { resolveFetch = () => resolve(Response.json(manifest)) }),
  })
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { source, storageKey: null }))
  )
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  await act(async () => trigger.click())
  assert.ok(document.querySelector('[data-slot="announcement-loading"]'), 'pending fetch shows the loading skeleton')
  assert.equal(document.querySelector('[data-slot="announcement-summary"]').textContent, '正在加载…')
  await act(async () => {
    resolveFetch()
    await Promise.resolve()
  })
  await flush()
  assert.equal(document.querySelector('[data-slot="announcement-loading"]'), null)
  const rows = [...document.querySelectorAll('[data-slot="announcement-item"]')]
  assert.equal(rows.length, 2)
  assert.equal(rows[0].querySelector('[data-slot="announcement-item-channel"]').textContent, 'Next')
  assert.equal(rows[1].querySelector('[data-slot="announcement-item-channel"]').textContent, 'Stable')
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新，2 条未读')
  assert.ok(trigger.querySelector('[data-slot="announcement-unread-dot"]'))

  // A non-2xx static feed leaves the panel in the error state (never a fake empty state).
  const failingSource = createStaticResearchAnnouncementSource({
    url: '/werden/api/announcements',
    fetchImpl: async () =>
      new Response(JSON.stringify({ code: 'ANNOUNCEMENTS_UNAVAILABLE' }), { status: 503 }),
  })
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { source: failingSource, storageKey: null }))
  )
  await flush()
  const error = document.querySelector('[data-slot="announcement-error"]')
  assert.ok(error, '503 feed shows the error state')
  assert.equal(error.getAttribute('role'), 'alert')
  assert.match(error.textContent, /公告加载失败/)
  assert.equal(trigger.getAttribute('aria-label'), '公告与版本更新')
  assert.equal(trigger.querySelector('[data-slot="announcement-unread-dot"]'), null)
})

test('loader receives an AbortSignal and it is aborted on unmount', async (t) => {
  const { root } = mount(t)
  let received
  const source = {
    id: 'abort-probe',
    load: (signal) => {
      received = signal
      return new Promise(() => {})
    },
  }
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { source, storageKey: null }))
  )
  await flush()
  assert.ok(received instanceof AbortSignal, 'source.load receives an AbortSignal')
  assert.equal(received.aborted, false)
  await act(async () => root.render(null))
  assert.equal(received.aborted, true, 'unmount aborts the in-flight load')
})

test('controlled readIds defer state to the host and storageKey=null disables local persistence', async (t) => {
  const { root, document, window } = mount(t)
  const items = makeItems()
  const changes = []
  await act(async () =>
    root.render(
      React.createElement(ResearchAnnouncementCenter, {
        items,
        readIds: [],
        onReadIdsChange: (ids) => changes.push(ids),
        storageKey: null,
      })
    )
  )
  await flush()
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  await act(async () => trigger.click())
  const panel = document.querySelector('[data-slot="announcement-panel"]')
  assert.match(panel.querySelector('[data-slot="announcement-footer"]').textContent, /已读状态由宿主管理/)
  const rows = [...panel.querySelectorAll('[data-slot="announcement-item"]')]
  await act(async () => rows[0].querySelector('[data-slot="announcement-item-trigger"]').click())
  assert.deepEqual(changes, [['r-pinned']])
  // Controlled value did not change → still unread until host passes the new array.
  assert.equal(rows[0].getAttribute('data-unread'), 'true')
  await act(async () =>
    root.render(
      React.createElement(ResearchAnnouncementCenter, {
        items,
        readIds: ['r-pinned'],
        onReadIdsChange: (ids) => changes.push(ids),
        storageKey: null,
      })
    )
  )
  const triggerAfter = document.querySelector('[data-slot="announcement-trigger"]')
  assert.equal(triggerAfter.getAttribute('aria-label'), '公告与版本更新，2 条未读')
  await act(async () => {
    const markAll = document.querySelector('[data-slot="announcement-mark-all-read"]')
    markAll.click()
  })
  assert.deepEqual(changes.at(-1), ['r-pinned', 'l-link', 'a-recent'])
  assert.equal(window.localStorage.getItem(RESEARCH_ANNOUNCEMENT_STORAGE_KEY), null)
})

test('Escape and outside pointerdown close the panel and restore focus to the bell', async (t) => {
  const { root, document, window } = mount(t)
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { items: makeItems(), storageKey: STORAGE_KEY }))
  )
  await flush()
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')

  await act(async () => trigger.click())
  assert.ok(document.querySelector('[data-slot="announcement-panel"]'))
  trigger.focus()
  await act(async () => {
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  })
  assert.equal(document.querySelector('[data-slot="announcement-panel"]'), null, 'Escape closes the panel')
  assert.equal(document.activeElement, trigger, 'focus returns to the trigger after Escape')

  await act(async () => trigger.click())
  assert.ok(document.querySelector('[data-slot="announcement-panel"]'))
  // Radix attaches the outside-pointerdown listener on a zero-delay timer and (because the
  // popover defers pointerdown-outside) dismisses on the following document click.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  await act(async () => {
    document.body.dispatchEvent(
      new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })
    )
    document.body.dispatchEvent(
      new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    )
  })
  assert.equal(document.querySelector('[data-slot="announcement-panel"]'), null, 'outside pointerdown + click closes the panel')
})

test('keyboard: Enter/Space semantics are native buttons, every interactive element is focusable and labelled', async (t) => {
  const { root, document } = mount(t)
  await act(async () =>
    root.render(React.createElement(ResearchAnnouncementCenter, { items: makeItems(), storageKey: STORAGE_KEY }))
  )
  await flush()
  const trigger = document.querySelector('[data-slot="announcement-trigger"]')
  assert.equal(trigger.tagName, 'BUTTON')
  assert.equal(trigger.getAttribute('type'), 'button')
  await act(async () => trigger.click())
  const panel = document.querySelector('[data-slot="announcement-panel"]')
  const buttons = [...panel.querySelectorAll('button')]
  assert.ok(buttons.length >= 3)
  for (const button of buttons) {
    assert.equal(button.getAttribute('type'), 'button')
    const hasName =
      Boolean(button.getAttribute('aria-label')) || button.textContent.trim().length > 0
    assert.ok(hasName, 'every panel button has an accessible name')
  }
  assert.equal(panel.querySelector('[data-slot="announcement-close"]').getAttribute('aria-label'), '关闭公告')
  assert.equal(panel.querySelector('[data-slot="announcement-refresh"]'), null, 'controlled items do not render refresh')
  const rows = [...panel.querySelectorAll('[data-slot="announcement-item-trigger"]')]
  assert.ok(rows.every((row) => row.tagName === 'BUTTON'))
  assert.ok(rows[0].getAttribute('aria-controls'))
})

// -------------------------------------------------------------- topbar wiring

test('ResearchTopbar mounts the announcement bell in the right cluster before the detail toggle and supports announcements={false}', async (t) => {
  const { root, document } = mount(t)
  const base = {
    demo: false,
    sidebarCollapsed: false,
    detailOpen: false,
    showDetailToggle: true,
    showWindowControls: false,
    onDetailOpenChange() {},
    onExit() {},
  }
  await act(async () => root.render(React.createElement(ResearchTopbar, base)))
  await flush()

  const header = document.querySelector('[data-slot="research-topbar"]')
  const rightCluster = header.lastElementChild
  const bell = rightCluster.querySelector('[data-slot="announcement-trigger"]')
  const detail = rightCluster.querySelector('[data-slot="research-topbar-detail"]')
  assert.ok(bell, 'bell trigger is rendered by default')
  assert.ok(detail, 'detail toggle still renders')
  assert.ok(
    bell.compareDocumentPosition(detail) & 4,
    'bell precedes the detail toggle in DOM order'
  )
  assert.equal(bell.getAttribute('aria-label'), '公告与版本更新')
  assert.equal(bell.querySelector('[data-slot="announcement-unread-dot"]'), null)

  await act(async () => root.render(React.createElement(ResearchTopbar, { ...base, announcements: false })))
  assert.equal(document.querySelector('[data-slot="announcement-trigger"]'), null, 'announcements={false} hides the bell')
  assert.ok(document.querySelector('[data-slot="research-topbar-detail"]'))

  await act(async () =>
    root.render(
      React.createElement(ResearchTopbar, {
        ...base,
        announcements: { items: sampleResearchAnnouncements },
      })
    )
  )
  await flush()
  const bell2 = document.querySelector('[data-slot="announcement-trigger"]')
  assert.equal(bell2.getAttribute('aria-label'), '公告与版本更新，3 条未读')
  assert.ok(bell2.querySelector('[data-slot="announcement-unread-dot"]'))

  await act(async () => bell2.click())
  const panel = document.querySelector('[data-slot="announcement-panel"]')
  assert.ok(panel, 'bell inside the topbar opens the announcement panel')
  assert.equal(panel.querySelectorAll('[data-slot="announcement-item"]').length, 3)
  assert.equal(panel.querySelector('[data-slot="announcement-item"]').getAttribute('data-type'), 'release')
})

test('ResearchWorkbench forwards announcements to ResearchTopbar in the synced source', () => {
  const bench = readFileSync(new URL('../registry/blocks/agent-ui/research-workbench/research-workbench.tsx', import.meta.url), 'utf8')
  assert.match(bench, /^  announcements,$/m)
  assert.match(bench, /\{\.\.\.\(announcements !== undefined \? \{ announcements \} : \{\}\)\}/)
  const types = readFileSync(new URL('../registry/blocks/agent-ui/research-workbench/research-types.ts', import.meta.url), 'utf8')
  assert.match(types, /import type \{ ResearchAnnouncementConfig \} from "@\/registry\/lib\/research-announcement"/)
  assert.equal((types.match(/^  announcements\?: ResearchAnnouncementConfig$/gm) ?? []).length, 2)
})

// --------------------------------------------------------- static token checks

test('announcement sources use semantic tokens only and do not depend on boardui, motion or remixicon', () => {
  const stripComments = (source) =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
  const files = [
    '../registry/lib/research-announcement.ts',
    '../registry/blocks/agent-ui/announcement-center/announcement-center.tsx',
  ].map((path) => stripComments(readFileSync(new URL(path, import.meta.url), 'utf8')))
  const combined = files.join('\n')
  assert.doesNotMatch(combined, /@remixicon|@boardui|\bmotion\/react\b|framer-motion|sortCx|\bcx\(/)
  assert.doesNotMatch(combined, /#[0-9a-fA-F]{3,8}\b/)
  assert.doesNotMatch(combined, /\b(?:rgba?|hsla?)\s*\(/)
  assert.doesNotMatch(combined, /\b(?:bg|text|border|ring)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/)
  assert.doesNotMatch(combined, /\b(?:bg|text|border)-(?:white|black)\b/)
  assert.doesNotMatch(combined, /--bui-/)
  const component = files[1]
  assert.match(component, /data-slot="announcement-trigger"/)
  assert.match(component, /data-slot="announcement-panel"/)
  assert.match(component, /data-slot="announcement-empty"/)
  assert.match(component, /data-slot="announcement-loading"/)
  assert.match(component, /data-slot="announcement-error"/)
  assert.match(component, /data-slot="announcement-unread-dot"/)
  assert.match(component, /data-slot="announcement-list"/)
  assert.match(component, /data-slot="announcement-item-channel"/)
  assert.match(component, /data-slot="announcement-item-unread-dot"/)
  assert.match(component, /data-slot="announcement-refresh"/)
  assert.match(component, /motion-reduce:/)
  assert.match(component, /aria-live="polite"/)
})
