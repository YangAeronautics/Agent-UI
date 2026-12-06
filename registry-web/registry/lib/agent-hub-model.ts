export type HubPermission = "allow" | "ask" | "restrict"
export type HubRuntimeId = "dsh-native" | "claude-code" | "codex"
export interface HubRuntime {
  id: HubRuntimeId
  label: string
  available: boolean
  reason?: string
}
export interface HubAgent {
  id: string
  name: string
  role: string
  kind: "builtin" | "external" | "custom"
  runtime: HubRuntimeId
  prompt: string
  skills: string[]
  plugins: string[]
  permissions: Record<string, HubPermission>
  revision: number
  isModified?: boolean
  permissionsMapped?: boolean
  tone?: 1 | 2 | 3 | 4 | 5
  status?: "idle" | "running" | "waiting_approval" | "error"
  stats?: { tokens: number; tasks: number; demo?: boolean }
}
export interface HubSkill {
  id: string
  label: string
  description: string
  category: string
  tags?: string[]
  dependencies?: string[]
  missingDependencies?: string[]
}
export interface HubPlugin {
  id: string
  label: string
  description?: string
  kind: "plugin" | "mcp"
  status: "ready" | "missing-key" | "offline"
}
export interface HubPack {
  id: string
  label: string
  skills: string[]
}
export interface HubRun {
  id: string
  title: string
  date: string
  action: "conversation" | "log"
}
export interface HubCreation {
  name: string
  role: string
  runtime: HubRuntimeId
  prompt?: string
  templateId?: string
}
export type HubAction = "chat" | "clone" | "export" | "reset" | "delete"
export type HubDraft = Pick<
  HubAgent,
  "name" | "runtime" | "prompt" | "skills" | "plugins" | "permissions"
>
export const permissionLabels = {
  allow: "自动允许",
  ask: "执行前确认",
  restrict: "只读 / 禁用写操作",
} as const
export function mergePack(
  current: string[],
  additions: string[],
  available: HubSkill[],
) {
  const ids = new Set(available.map((x) => x.id))
  return [...new Set([...current, ...additions.filter((id) => ids.has(id))])]
}
export function withPlugins(
  draft: HubDraft,
  plugins: string[],
): Partial<HubDraft> {
  return {
    plugins,
    permissions: Object.fromEntries(
      plugins.map(
        (id) => [id, Object.hasOwn(draft.permissions, id) ? draft.permissions[id] ?? "ask" : "ask"] as const,
      ),
    ),
  }
}
export function promptPreview(draft: HubDraft, catalog: HubSkill[]) {
  return [
    draft.prompt,
    "## 已挂载 Skill 索引",
    ...draft.skills.map((id) => {
      const item = catalog.find((skill) => skill.id === id)
      return item
        ? `- ${item.label} [${item.category}]：${item.description}`
        : `- ${id}`
    }),
    "## 插件与 MCP 权限",
    ...draft.plugins.map(
      (id) => `- ${id}：${permissionLabels[draft.permissions[id] ?? "ask"]}`,
    ),
  ].join("\n")
}
