import test from "node:test"
import assert from "node:assert/strict"
import {
  mergePack,
  withPlugins,
  promptPreview,
} from "../registry/lib/agent-hub-model.ts"

const catalog = [
  { id: "lookup", label: "检索", category: "文献", description: "检索原文" },
  { id: "audit", label: "审校", category: "文献", description: "核对出处" },
]
test("adding a pack keeps order and unavailable existing members, skipping duplicate or unavailable additions", () => {
  const before = ["legacy", "lookup"]
  const additions = ["audit", "missing", "lookup", "audit"]
  assert.deepEqual(mergePack(before, additions, catalog), [
    "legacy",
    "lookup",
    "audit",
  ])
  assert.deepEqual(before, ["legacy", "lookup"])
})
test("permissions survive retained mounts; new and reattached plugins ask before running", () => {
  const draft = {
    plugins: ["a", "b"],
    permissions: { a: "allow", b: "restrict" },
  }
  const next = withPlugins(draft, ["b", "c"])
  assert.deepEqual(next, {
    plugins: ["b", "c"],
    permissions: { b: "restrict", c: "ask" },
  })
  assert.equal(withPlugins(next, ["b", "a"]).permissions.a, "ask")
  assert.deepEqual(draft.permissions, { a: "allow", b: "restrict" })
})
test("preview includes the draft, only mounted skill index and only active permissions", () => {
  const value = promptPreview(
    {
      prompt: "# 当前草稿",
      skills: ["lookup", "legacy"],
      plugins: ["a", "b"],
      permissions: { a: "restrict", inactive: "allow" },
    },
    catalog,
  )
  assert.match(value, /^# 当前草稿/)
  assert.match(value, /检索 \[文献\]：检索原文/)
  assert.match(value, /- legacy/)
  assert.match(value, /a：只读/)
  assert.match(value, /b：执行前确认/)
  assert.doesNotMatch(value, /审校|inactive/)
})
