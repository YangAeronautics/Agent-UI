import groupsData from "./gallery-groups.json"
import type { SingleComponentItem } from "@/app/_demos/types"

/* ============================================================================
 * 按用途分组（task-first grouping）
 *
 * 组件数量过百之后，「一行四列卡片墙 + 五个技术分类」已经不够用：
 * 用户真正的问题是「我要做会话列表 / 审批卡 / 设置面板，该拿哪几个？」。
 * 所以这里按任务场景分组，与 `registry.json` 的层级（ui / block / theme）
 * 是两套正交的坐标：层级回答「它是什么」，分组回答「拿它做什么」。
 *
 * 成员表放在 gallery-groups.json 里，由 `pnpm gallery:check` 校验：
 *  - 单一组件走廊里的每个注册名必须且只能出现在一个分组中；
 *  - 分组里不允许出现画廊里不存在的名字。
 * ============================================================================ */

export interface GalleryGroup {
  id: string
  label: string
  hint: string
  order: number
  members: readonly string[]
}

/** 兜底分组：新组件还没归类时落在这里，并在检查里报出来 */
export const FALLBACK_GROUP_ID: string = groupsData.fallbackGroup

export const FALLBACK_GROUP: GalleryGroup = {
  id: FALLBACK_GROUP_ID,
  label: "尚未归类",
  hint: "已进入单一组件走廊，但还没有归入用途分组",
  order: 999,
  members: [],
}

export const GALLERY_GROUPS: readonly GalleryGroup[] = (
  groupsData.groups as GalleryGroup[]
)
  .slice()
  .sort((a, b) => a.order - b.order)

export const GALLERY_GROUP_BY_ID: ReadonlyMap<string, GalleryGroup> = new Map(
  [...GALLERY_GROUPS, FALLBACK_GROUP].map((group) => [group.id, group])
)

/** 注册名 → 分组 id；同一注册名只能归属一个分组 */
export const GROUP_OF: ReadonlyMap<string, string> = new Map(
  GALLERY_GROUPS.flatMap((group) =>
    group.members.map((member) => [member, group.id] as const)
  )
)

export function groupIdFor(registryName: string): string {
  return GROUP_OF.get(registryName) ?? FALLBACK_GROUP_ID
}

export function groupLabel(groupId: string): string {
  return GALLERY_GROUP_BY_ID.get(groupId)?.label ?? FALLBACK_GROUP.label
}

export interface GroupedSingles {
  group: GalleryGroup
  items: readonly SingleComponentItem[]
}

/**
 * 把卡片按用途分组。空分组不返回（避免出现「点进去什么都没有」）；
 * 兜底分组永远排在最后。
 */
export function groupSingles(
  items: readonly SingleComponentItem[]
): GroupedSingles[] {
  const buckets = new Map<string, SingleComponentItem[]>()
  for (const item of items) {
    const groupId = groupIdFor(item.registryName)
    const bucket = buckets.get(groupId)
    if (bucket) bucket.push(item)
    else buckets.set(groupId, [item])
  }

  const ordered: GroupedSingles[] = []
  for (const group of GALLERY_GROUPS) {
    const bucket = buckets.get(group.id)
    if (bucket && bucket.length > 0) ordered.push({ group, items: bucket })
  }
  const orphan = buckets.get(FALLBACK_GROUP_ID)
  if (orphan && orphan.length > 0) {
    ordered.push({ group: FALLBACK_GROUP, items: orphan })
  }
  return ordered
}
