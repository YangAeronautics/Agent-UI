/**
 * W590 真实浏览器测试启动器：esbuild 打包夹具（真实 ComposerModelPicker 源码）→ 写临时 HTML →
 * 调 Playwright(Python, 系统 Chrome) 跑真实键盘事件序列（见 composer-model-picker-escape.py）。
 *
 * 用法（Agent-UI registry-web 目录下）：
 *   node tests/browser/run-composer-model-picker-escape.mjs
 * 依赖：node>=22、registry-web/node_modules（esbuild/react/react-dom）、系统 Chrome、
 *      Python 包 playwright（`pip install playwright`，用系统 Chrome channel 不需再下载浏览器）。
 * 这是补充性的真实浏览器回归（jsdom 单测 composer-model-picker.spec.ts 仍保留）。
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const registryWeb = resolve(here, '../..')
const require = createRequire(join(registryWeb, 'package.json'))
const { build } = require('esbuild')

/** `@/registry/*` 这类导入不带扩展名，插件解析后要自己补齐 .tsx/.ts。 */
function resolveWithExtension(base) {
  const candidates = [base, `${base}.tsx`, `${base}.ts`, `${base}.json`, `${base}/index.tsx`, `${base}/index.ts`]
  return candidates.find((candidate) => existsSync(candidate)) ?? base
}

const outDir = join(tmpdir(), 'w590-picker-browser')
mkdirSync(outDir, { recursive: true })
const bundlePath = join(outDir, 'bundle.js')

await build({
  entryPoints: [join(here, 'composer-model-picker-escape.fixture.tsx')],
  outfile: bundlePath,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome120'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  nodePaths: [join(registryWeb, 'node_modules')],
  plugins: [
    {
      name: 'agent-ui-registry-alias',
      setup(b) {
        // `@/registry/*` → registry-web/registry/*
        b.onResolve({ filter: /^@\/registry\// }, (args) => ({
          path: resolveWithExtension(join(registryWeb, 'registry', args.path.slice('@/registry/'.length))),
        }))
        b.onResolve({ filter: /^@\// }, (args) => ({
          path: resolveWithExtension(join(registryWeb, args.path.slice(2))),
        }))
      },
    },
  ],
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.jpeg': 'dataurl', '.svg': 'dataurl', '.woff2': 'dataurl' },
  logLevel: 'warning',
})

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>W590 composer-model-picker escape browser test</title>
<style>
  html, body { margin: 0; padding: 0; font-family: system-ui, sans-serif; }
  /* 只为让面板尺寸/层级可见；行为断言不依赖这些样式。
     真实工程里由编译后的作用域 CSS 提供：浮层根 pointer-events:none、面板 pointer-events:auto。 */
  [data-werden-portal] { pointer-events: none; }
  [data-werden-portal] [data-slot="composer-model-panel"] { pointer-events: auto; }
  [data-slot="composer-model-panel"] { background: #fff; border: 1px solid #ccc; border-radius: 12px; }
  [data-slot="composer-model-trigger"] { padding: 6px 10px; }
</style>
</head>
<body>
<div id="root"></div>
<script src="./bundle.js"></script>
</body>
</html>
`
const htmlPath = join(outDir, 'fixture.html')
writeFileSync(htmlPath, html, 'utf8')

const python = process.env.W590_PYTHON ?? 'python'
const run = spawnSync(python, [join(here, 'composer-model-picker-escape.py'), pathToFileURL(htmlPath).href], {
  stdio: 'inherit',
  encoding: 'utf8',
})
if (run.error) {
  console.error(run.error.message)
  process.exit(1)
}
process.exit(run.status ?? 1)
