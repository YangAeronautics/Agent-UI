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
      const p = ['.tsx', '.ts'].map(e => fileURLToPath(new URL(base.href + e))).find(existsSync)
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

function mount(t) {
  const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true })
  const openCalls = []
  Object.defineProperty(dom.window, 'open', {
    configurable: true,
    writable: true,
    value: (...args) => {
      openCalls.push(args)
      return null
    },
  })
  dom.window.matchMedia = dom.window.matchMedia || (() => ({
    matches: false,
    media: '',
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() { return false },
  }))
  const globals = {
    window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node,
    NodeFilter: dom.window.NodeFilter, HTMLInputElement: dom.window.HTMLInputElement,
    CustomEvent: dom.window.CustomEvent, MutationObserver: dom.window.MutationObserver,
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
    cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    IS_REACT_ACT_ENVIRONMENT: true,
  }
  const previous = Object.entries(globals).map(([key, value]) => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
    return [key, descriptor]
  })
  const root = createRoot(dom.window.document.getElementById('root'))
  t.after(async () => {
    await act(async () => root.unmount())
    dom.window.close()
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  return { root, document: dom.window.document, openCalls }
}

const AUTHENTICATED_USER = { displayName: '陈予安', email: 'chen@example.com', emailVerified: true }
const BASE_AUTH = { phase: 'authenticated', user: AUTHENTICATED_USER }

async function renderCard(t, props) {
  const { root, document, openCalls } = mount(t)
  const { OidcAccountCard } = require('../registry/blocks/agent-ui/auth-card.tsx')
  await act(async () => root.render(React.createElement(OidcAccountCard, props)))
  return { root, document, openCalls, render: async next => act(async () => root.render(React.createElement(OidcAccountCard, next))) }
}

async function flush() {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

test('four account-card states keep their existing copy, slots and registrationEnabled login label', async (t) => {
  const { document, render } = await renderCard(t, { oidc: { phase: 'unauthenticated' } })
  let card = document.querySelector('[data-slot="oidc-account-card"]')
  assert.equal(card.getAttribute('data-phase'), 'unauthenticated')
  assert.match(document.querySelector('[data-slot="oidc-login-button"]').textContent, /登录科研账号$/)
  assert.equal(document.querySelector('[data-slot="oidc-register-button"]'), null)
  assert.equal(document.querySelector('[data-slot="oidc-phone-entry"]'), null)

  await render({ oidc: { phase: 'unauthenticated', registrationEnabled: true } })
  assert.equal(
    document.querySelector('[data-slot="oidc-login-button"]').textContent.trim(),
    '登录 / 注册科研账号',
    'registrationEnabled keeps the existing login label behavior'
  )
  assert.ok(document.querySelector('[data-slot="oidc-register-button"]'), 'registrationEnabled shows the registration entry')

  await render({ oidc: { phase: 'pending', authorizationUrl: 'https://accounts.example.com/auth', registrationEnabled: true, phoneVerificationEnabled: true } })
  card = document.querySelector('[data-slot="oidc-account-card"]')
  assert.equal(card.getAttribute('data-phase'), 'pending')
  assert.ok(document.querySelector('[data-slot="oidc-cancel-button"]'))
  assert.equal(document.querySelector('[data-slot="oidc-register-button"]'), null)
  assert.equal(document.querySelector('[data-slot="oidc-phone-entry"]'), null)
  assert.equal(document.querySelector('[data-slot="oidc-refresh-button"]'), null)

  await render({
    oidc: { ...BASE_AUTH, registrationEnabled: true, phoneVerificationEnabled: true },
    actions: { onLogout: async () => {} },
  })
  card = document.querySelector('[data-slot="oidc-account-card"]')
  assert.equal(card.getAttribute('data-phase'), 'authenticated')
  assert.match(document.querySelector('[data-slot="oidc-account-email"]').textContent, /chen@example.com/)
  assert.ok(document.querySelector('[data-slot="oidc-logout"]'))
  assert.equal(document.querySelector('[data-slot="oidc-register-button"]'), null)
  assert.equal(document.querySelector('[data-slot="oidc-phone-entry"]'), null)

  await render({ oidc: { phase: 'error', error: { code: 'OIDC_CANCELLED', cancelled: true, message: 'cancelled' } } })
  card = document.querySelector('[data-slot="oidc-account-card"]')
  assert.equal(card.getAttribute('data-phase'), 'cancelled')
  assert.match(document.querySelector('[data-slot="oidc-cancelled-message"]').textContent, /登录已取消/)
  assert.equal(document.querySelector('[data-slot="oidc-login-button"]').textContent.trim(), '重新登录')

  await render({ oidc: { phase: 'error', error: { code: 'OIDC_DISCOVERY_FAILED', message: 'down' } } })
  card = document.querySelector('[data-slot="oidc-account-card"]')
  assert.equal(card.getAttribute('data-phase'), 'error')
  assert.match(document.querySelector('[data-slot="oidc-error-message"]').textContent, /科研账号服务暂时不可用/)
})

test('registration entry follows registrationEnabled and invokes the host onOidcRegister action without window.open', async (t) => {
  let calls = 0
  const register = async () => { calls += 1 }
  const { document, openCalls, render } = await renderCard(t, { oidc: { phase: 'unauthenticated' }, actions: { onOidcRegister: register } })

  // registrationEnabled absent/false hides the entry in all three states.
  for (const state of [
    { phase: 'unauthenticated' },
    { phase: 'error', error: { code: 'OIDC_CANCELLED', cancelled: true } },
    { phase: 'error', error: { code: 'OIDC_TIMEOUT' } },
  ]) {
    for (const registrationEnabled of [undefined, false]) {
      await render({ oidc: { ...state, ...(registrationEnabled === undefined ? {} : { registrationEnabled }) }, actions: { onOidcRegister: register } })
      assert.equal(
        document.querySelector('[data-slot="oidc-register-button"]'),
        null,
        `registration entry hidden for registrationEnabled=${String(registrationEnabled)} in ${state.phase}${state.error?.cancelled ? '/cancelled' : ''}`
      )
    }
  }

  // enabled + host action: shown in unauthenticated / cancelled / error, clicks the host action, never window.open.
  const enabledStates = [
    { phase: 'unauthenticated', registrationEnabled: true },
    { phase: 'error', error: { code: 'OIDC_CANCELLED', cancelled: true }, registrationEnabled: true },
    { phase: 'error', error: { code: 'OIDC_TIMEOUT' }, registrationEnabled: true },
  ]
  for (const oidc of enabledStates) {
    await render({ oidc, actions: { onOidcRegister: register } })
    const button = document.querySelector('[data-slot="oidc-register-button"]')
    assert.ok(button, `registration entry renders in ${oidc.phase}${oidc.error?.cancelled ? '/cancelled' : ''}`)
    assert.equal(button.tagName, 'BUTTON')
    assert.equal(button.getAttribute('href'), null)
    assert.equal(button.disabled, false)
    assert.match(button.textContent, /注册科研账号/)
    const before = calls
    await act(async () => button.click())
    await flush()
    assert.equal(calls, before + 1, 'clicking the registration entry invokes the host onOidcRegister action')
  }
  assert.equal(openCalls.length, 0, 'registration flow must not call window.open directly')

  // missing onOidcRegister: entry is rendered but disabled and does nothing.
  await render({ oidc: { phase: 'unauthenticated', registrationEnabled: true }, actions: {} })
  const disabledButton = document.querySelector('[data-slot="oidc-register-button"]')
  assert.ok(disabledButton)
  assert.equal(disabledButton.disabled, true, 'registration entry is disabled without onOidcRegister')
  const beforeDisabledClick = calls
  await act(async () => disabledButton.click())
  assert.equal(calls, beforeDisabledClick)

  // rejected host action: unauthenticated shows the action error; error state shows the failure message.
  await render({
    oidc: { phase: 'unauthenticated', registrationEnabled: true },
    actions: { onOidcRegister: () => Promise.reject(new Error('register failed')) },
  })
  await act(async () => document.querySelector('[data-slot="oidc-register-button"]').click())
  await flush()
  assert.match(
    document.querySelector('[data-slot="oidc-action-error"]').textContent,
    /注册未完成，请稍后重试。/
  )
  assert.equal(openCalls.length, 0)

  await render({
    oidc: { phase: 'error', error: { code: 'OIDC_TIMEOUT' }, registrationEnabled: true },
    actions: { onOidcRegister: () => Promise.reject(new Error('register failed')) },
  })
  await act(async () => document.querySelector('[data-slot="oidc-register-button"]').click())
  await flush()
  assert.match(
    document.querySelector('[data-slot="oidc-error-message"]').textContent,
    /注册未完成，请稍后重试。/
  )
  assert.equal(openCalls.length, 0)

  // pending / authenticated states never show the registration entry.
  for (const oidc of [
    { phase: 'pending', authorizationUrl: 'https://accounts.example.com/auth', registrationEnabled: true },
    { phase: 'authenticated', user: AUTHENTICATED_USER, registrationEnabled: true },
  ]) {
    await render({ oidc, actions: { onOidcRegister: register } })
    assert.equal(document.querySelector('[data-slot="oidc-register-button"]'), null, `no registration entry in ${oidc.phase}`)
  }
})

test('phone verification entry is hidden by default, disabled when enabled, and makes no launch promise', async (t) => {
  const { document, render } = await renderCard(t, { oidc: { phase: 'unauthenticated' } })
  assert.equal(document.querySelector('[data-slot="oidc-phone-entry"]'), null)

  await render({ oidc: { phase: 'unauthenticated', phoneVerificationEnabled: false } })
  assert.equal(document.querySelector('[data-slot="oidc-phone-entry"]'), null)

  await render({ oidc: { phase: 'unauthenticated', phoneVerificationEnabled: true } })
  let entry = document.querySelector('[data-slot="oidc-phone-entry"]')
  assert.ok(entry, 'enabled phone entry renders')
  assert.equal(entry.tagName, 'BUTTON')
  assert.equal(entry.disabled, true)
  assert.equal(entry.getAttribute('aria-disabled'), 'true')
  assert.match(entry.textContent, /手机验证码注册\/登录/)
  assert.match(document.querySelector('[data-slot="oidc-phone-entry-hint"]').textContent, /当前仅支持邮箱注册与验证/)
  const copy = document.querySelector('[data-slot="oidc-account-card"]').textContent
  assert.doesNotMatch(copy, /即将上线|敬请期待/)

  for (const oidc of [
    { phase: 'error', error: { code: 'OIDC_CANCELLED', cancelled: true }, phoneVerificationEnabled: true },
    { phase: 'error', error: { code: 'OIDC_TIMEOUT' }, phoneVerificationEnabled: true },
  ]) {
    await render({ oidc })
    entry = document.querySelector('[data-slot="oidc-phone-entry"]')
    assert.ok(entry, `phone entry renders in ${oidc.error.cancelled ? 'cancelled' : 'error'} state when enabled`)
    assert.equal(entry.disabled, true)
    assert.equal(entry.getAttribute('aria-disabled'), 'true')
  }

  for (const oidc of [
    { phase: 'pending', authorizationUrl: 'https://accounts.example.com/auth', phoneVerificationEnabled: true },
    { phase: 'authenticated', user: AUTHENTICATED_USER, phoneVerificationEnabled: true },
  ]) {
    await render({ oidc })
    assert.equal(document.querySelector('[data-slot="oidc-phone-entry"]'), null, `no phone entry in ${oidc.phase}`)
  }
})

test('authenticated refresh button calls onRefresh, disables without it, and shows the refresh failure copy', async (t) => {
  let calls = 0
  const { document, render } = await renderCard(t, {
    oidc: BASE_AUTH,
    actions: { onRefresh: async () => { calls += 1 } },
  })
  let button = document.querySelector('[data-slot="oidc-refresh-button"]')
  assert.ok(button, 'authenticated state exposes the refresh button')
  assert.match(button.textContent, /刷新账号状态/)
  assert.equal(button.disabled, false)
  await act(async () => button.click())
  await flush()
  assert.equal(calls, 1)

  await render({ oidc: BASE_AUTH, actions: { onLogout: async () => {} } })
  button = document.querySelector('[data-slot="oidc-refresh-button"]')
  assert.ok(button)
  assert.equal(button.disabled, true, 'refresh button is disabled when the host does not provide onRefresh')
  await act(async () => button.click())
  assert.equal(calls, 1)

  await render({
    oidc: BASE_AUTH,
    actions: { onRefresh: () => Promise.reject(new Error('refresh failed')) },
  })
  button = document.querySelector('[data-slot="oidc-refresh-button"]')
  await act(async () => button.click())
  await flush()
  assert.match(
    document.querySelector('[data-slot="oidc-action-error"]').textContent,
    /刷新失败，请稍后重试。/
  )
  assert.equal(document.querySelector('[data-slot="oidc-refresh-button"]').disabled, false)

  // Error state exposes its optional refresh action through the same onRefresh callback.
  let errorRefreshCalls = 0
  await render({
    oidc: { phase: 'error', error: { code: 'OIDC_CALLBACK_ERROR' } },
    actions: { onRefresh: async () => { errorRefreshCalls += 1 } },
  })
  const errorRefresh = document.querySelector('[data-slot="oidc-error-refresh-button"]')
  assert.ok(errorRefresh)
  await act(async () => errorRefresh.click())
  await flush()
  assert.equal(errorRefreshCalls, 1)

  await render({ oidc: { phase: 'error', error: { code: 'OIDC_CALLBACK_ERROR' } } })
  assert.equal(document.querySelector('[data-slot="oidc-error-refresh-button"]').disabled, true)
})

test('account dialog forwards onOidcRegister and onRefresh; settings and first-run forward both actions', async (t) => {
  const { root, document, openCalls } = mount(t)
  const { ResearchAccountDialog } = require('../registry/blocks/agent-ui/research-workbench/research-account-dialog.tsx')
  let registerCalls = 0
  let refreshCalls = 0
  await act(async () => root.render(React.createElement(ResearchAccountDialog, {
    open: true,
    mode: 'auth',
    account: { status: 'unauthenticated', apiConfigured: true, oidc: { phase: 'unauthenticated', registrationEnabled: true } },
    actions: { onOidcRegister: async () => { registerCalls += 1 } },
    onOpenChange() {},
  })))
  const registerButton = document.querySelector('[data-slot="oidc-register-button"]')
  assert.ok(registerButton, 'account dialog renders the registration entry')
  assert.equal(registerButton.disabled, false)
  await act(async () => registerButton.click())
  await flush()
  assert.equal(registerCalls, 1, 'account dialog forwards actions.onOidcRegister')
  assert.equal(openCalls.length, 0, 'registration stays a host action, not a direct window.open')

  await act(async () => root.render(React.createElement(ResearchAccountDialog, {
    open: true,
    mode: 'auth',
    account: { status: 'authenticated', apiConfigured: true, oidc: BASE_AUTH },
    actions: { onRefresh: async () => { refreshCalls += 1 } },
    onOpenChange() {},
  })))
  const refreshButton = document.querySelector('[data-slot="oidc-refresh-button"]')
  assert.ok(refreshButton, 'account dialog renders the OidcAccountCard refresh button')
  assert.equal(refreshButton.disabled, false)
  await act(async () => refreshButton.click())
  await flush()
  assert.equal(refreshCalls, 1, 'account dialog forwards actions.onRefresh')

  for (const rel of ['research-settings.tsx', 'research-first-run-flow.tsx']) {
    const source = readFileSync(new URL('../registry/blocks/agent-ui/research-workbench/' + rel, import.meta.url), 'utf8')
    assert.match(
      source,
      /\.\.\.\(accountActions\?\.onOidcRegister \? \{ onOidcRegister: accountActions\.onOidcRegister \} : \{\}\)/,
      `${rel} must forward accountActions.onOidcRegister`
    )
    assert.match(
      source,
      /\.\.\.\(accountActions\?\.onRefresh \? \{ onRefresh: accountActions\.onRefresh \} : \{\}\)/,
      `${rel} must forward accountActions.onRefresh`
    )
  }
})
