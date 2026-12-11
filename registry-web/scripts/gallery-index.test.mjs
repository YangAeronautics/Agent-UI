import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"

import {
  KNOWN_UNPREVIEWED,
  ROOT,
  SNAPSHOT_FILE,
  buildSnapshot,
  formatSnapshot,
} from "./gallery-index.mjs"

const snapshot = buildSnapshot()

test("registry 资产清单与类型分布", () => {
  assert.equal(snapshot.stats.registry.total, 306)
  assert.deepEqual(snapshot.stats.registry.byType, {
    "registry:block": 157,
    "registry:hook": 5,
    "registry:lib": 17,
    "registry:theme": 3,
    "registry:ui": 124,
  })
  assert.equal(
    Object.values(snapshot.stats.registry.byType).reduce((sum, n) => sum + n, 0),
    snapshot.stats.registry.total
  )
})

test("每个资产的 files[].path 都真实存在", () => {
  const broken = snapshot.assets.filter((asset) => !asset.pathExists)
  assert.deepEqual(broken, [])
  for (const asset of snapshot.assets) {
    assert.ok(asset.path.length > 0, `${asset.name} 缺少 path`)
    assert.ok(
      asset.path.startsWith("registry/"),
      `${asset.name} 的 path 应以 registry/ 开头：${asset.path}`
    )
    if (asset.type === "registry:theme") {
      assert.equal(asset.path, `registry/themes/${asset.name}.json`)
    } else {
      assert.match(asset.path, /\.(tsx|ts)$/)
    }
  }
})

test("展位总数、去重与 approval-panel 的双展位", () => {
  assert.equal(snapshot.stats.placements.total, 178)
  assert.equal(snapshot.stats.placements.uniqueAssets, 177)
  assert.deepEqual(snapshot.stats.placements.bySurface, { batch: 72, page: 106 })

  assert.equal(snapshot.duplicates.length, 1)
  assert.deepEqual(snapshot.duplicates[0], {
    asset: "approval-panel",
    placements: ["block-composer-takeovers", "single-approval-panel"],
  })

  const ids = snapshot.placements.map((placement) => placement.id)
  assert.equal(new Set(ids).size, ids.length, "展位 id 不允许重复")
})

test("展位与资产双向一致：不引用不存在的注册名，预览数等于唯一展位资产数", () => {
  const names = new Set(snapshot.assets.map((asset) => asset.name))
  for (const placement of snapshot.placements) {
    assert.ok(names.has(placement.asset), `未知注册名 ${placement.asset}`)
    assert.ok(["page", "batch"].includes(placement.surface))
    assert.ok(["booth", "card"].includes(placement.kind))
  }
  const previewed = snapshot.assets.filter((asset) => asset.placements.length > 0)
  assert.equal(previewed.length, snapshot.stats.placements.uniqueAssets)
})

test("覆盖分类：可预览 / 内部依赖 / 叶子 / 主题，且叶子名单已登记", () => {
  const { coverage } = snapshot.stats
  assert.deepEqual(coverage, {
    previewed: 177,
    internal: 120,
    leaf: 7,
    theme: 2,
  })
  assert.equal(
    coverage.previewed + coverage.internal + coverage.leaf + coverage.theme,
    snapshot.stats.registry.total
  )

  const leaves = snapshot.assets
    .filter((asset) => asset.coverage === "leaf")
    .map((asset) => asset.name)
  assert.deepEqual(leaves, Object.keys(KNOWN_UNPREVIEWED).sort())

  for (const name of leaves) {
    assert.ok(
      KNOWN_UNPREVIEWED[name].length >= 6,
      `${name} 的未预览原因太短，无法指导后续补展位`
    )
  }

  for (const asset of snapshot.assets) {
    if (asset.coverage === "previewed") {
      assert.ok(asset.placements.length > 0)
    } else {
      assert.equal(asset.placements.length, 0)
      if (asset.type === "registry:theme") assert.equal(asset.coverage, "theme")
    }
  }
})

test("slice 结构：3 个总览切片 + 14 个批量切片，demo 模块全部有归属", () => {
  assert.equal(snapshot.slices.length, 17)
  assert.equal(snapshot.slices.filter((slice) => slice.surface === "page").length, 3)
  assert.equal(snapshot.slices.filter((slice) => slice.surface === "batch").length, 14)

  const sliceIds = new Set(snapshot.slices.map((slice) => slice.id))
  for (const placement of snapshot.placements) {
    assert.ok(sliceIds.has(placement.slice), `未知 slice ${placement.slice}`)
  }
  for (const slice of snapshot.slices) {
    assert.ok(slice.placements.length > 0, `slice ${slice.id} 没有任何展位`)
  }

  const demoFiles = fs
    .readdirSync(path.join(ROOT, "app", "_demos"))
    .filter((name) => name.endsWith(".demo.tsx") || name.endsWith(".demo.ts"))
  const helpers = new Set(["investigation-panel.demo.tsx", "kpi-row.demo.tsx"])
  const owned = new Set(snapshot.slices.flatMap((slice) => slice.files))
  assert.deepEqual(
    demoFiles.filter((name) => !owned.has(name) && !helpers.has(name)),
    [],
    "存在没有归属 slice 的 demo 模块"
  )
  for (const helper of helpers) {
    assert.ok(demoFiles.includes(helper), `helper 名单里的 ${helper} 已不存在`)
    assert.ok(!owned.has(helper), `${helper} 不应同时归属 slice`)
  }

  const sessionSlice = snapshot.slices.find((slice) => slice.id === "session-mgmt")
  assert.ok(sessionSlice)
  assert.equal(sessionSlice.files.length, 2, "会话历史管理应由两个作者模块合并")
  assert.equal(sessionSlice.placements.length, 4)
  assert.equal(sessionSlice.kind, "booths")
})

test("快照可重复生成：确定性排序，无时间戳", () => {
  const again = buildSnapshot()
  assert.equal(formatSnapshot(again), formatSnapshot(snapshot))
})

test("落盘的 gallery-snapshot.json 与源码一致（漂移检测）", () => {
  const current = fs.readFileSync(SNAPSHOT_FILE, "utf8")
  assert.equal(
    current,
    formatSnapshot(snapshot),
    "快照漂移：请运行 pnpm --dir registry-web gallery:write"
  )
})

test("用途分组：85 个单一组件各归一组，且分组与层级正交", () => {
  const groupsFile = path.join(ROOT, "app", "_lib", "gallery-groups.json")
  const groups = JSON.parse(fs.readFileSync(groupsFile, "utf8")).groups
  const singles = snapshot.placements
    .filter((placement) => placement.slice === "singles")
    .map((placement) => placement.asset)
  const members = groups.flatMap((group) => group.members)

  assert.equal(groups.length, 8)
  assert.equal(members.length, singles.length)
  assert.equal(new Set(members).size, members.length, "同一个注册名只能归入一个分组")
  assert.deepEqual([...members].sort(), [...singles].sort())

  assert.equal(new Set(groups.map((group) => group.id)).size, groups.length)
  for (const group of groups) {
    assert.ok(group.label.length > 0, `${group.id} 缺少 label`)
    assert.ok(group.hint.length >= 8, `${group.id} 的 hint 太短，无法说明用途`)
  }

  // buildSnapshot 在模块加载时已跑过一遍校验；这里再断言总数，防止两边口径漂移
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, "registry.json"), "utf8")
  )
  assert.equal(registry.items.length, snapshot.stats.registry.total)
})
