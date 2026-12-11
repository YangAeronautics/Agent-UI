import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { createRequire, registerHooks } from "node:module"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const require = createRequire(import.meta.url)
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/registry/")) {
      const base = fileURLToPath(new URL("../" + specifier.slice(2), import.meta.url))
      const path = [".tsx", ".ts"].map(ext => base + ext).find(existsSync)
      if (path) return { url: pathToFileURL(path).href, shortCircuit: true }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.includes("/registry/") && /\.tsx?$/.test(url)) {
      const source = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.ReactJSX,
          target: ts.ScriptTarget.ES2022,
        },
      }).outputText
      return { source, format: "commonjs", shortCircuit: true }
    }
    return next(url, context)
  },
})

const { formatKpiDelta, formatKpiValue } = require("../registry/lib/kpi-format.ts")

test("compact and currency values keep the same units the tiles show", () => {
  assert.equal(formatKpiValue({ value: 1_284_000, format: "compact" }), "1.3M")
  assert.equal(formatKpiValue({ value: 1_284_000, format: "compact", decimals: 2 }), "1.28M")
  assert.equal(formatKpiValue({ value: 8_960_000, format: "compact", decimals: 2 }), "8.96M")
  assert.equal(formatKpiValue({ value: 42.6, format: "currency" }), "$42.60")
  assert.equal(formatKpiValue({ value: 1_200_000, format: "currency" }), "$1.2M")
  assert.equal(formatKpiValue({ value: 42.6, format: "currency", currency: "CNY" }), "CN¥42.60")
})

test("percent takes percentage points and ratio renders the times sign", () => {
  assert.equal(formatKpiValue({ value: 92.4, format: "percent" }), "92.4%")
  assert.equal(formatKpiValue({ value: 3.4, format: "ratio" }), "3.4×")
  assert.equal(formatKpiValue({ value: 1284, format: "number" }), "1,284")
  assert.equal(formatKpiValue({ value: 1284, format: "number", decimals: 2 }), "1,284.00")
})

test("missing values stay a dash and never look like zero", () => {
  assert.equal(formatKpiValue({ value: null }), "—")
  assert.equal(formatKpiValue({ value: Number.NaN }), "—")
  assert.equal(formatKpiValue({ value: Number.POSITIVE_INFINITY }), "—")
})

test("delta is unsigned percent text; direction is carried separately", () => {
  assert.equal(formatKpiDelta(0.124), "12.4%")
  assert.equal(formatKpiDelta(-0.031), "3.1%")
  assert.equal(formatKpiDelta(0), "0%")
})
