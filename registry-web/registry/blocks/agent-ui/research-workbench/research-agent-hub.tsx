"use client"

import * as React from "react"
import { Dialog, Tabs } from "radix-ui"
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  Ellipsis,
  Plus,
  ShieldAlert,
  Sparkle,
  X,
} from "lucide-react"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Empty, EmptyTitle, EmptyDescription } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"
import { Input } from "@/registry/ui/input"
import { Textarea } from "@/registry/ui/textarea"
import { PermissionEditor } from "@/registry/ui/permission-editor"
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"
import {
  PortalContainerProvider,
  usePortalContainer,
} from "@/registry/ui/portal-container"
import {
  TokenInput,
  type TokenInputValue,
  type TokenSuggestion,
} from "@/registry/ui/token-input"
import { cn } from "@/registry/lib/utils"
import {
  mergePack,
  promptPreview,
  withPlugins,
  type HubAgent,
  type HubRuntime,
  type HubSkill,
  type HubPlugin,
  type HubRun,
  type HubDraft,
  type HubPack,
  type HubCreation,
  type HubAction,
} from "@/registry/lib/agent-hub-model"
export type * from "@/registry/lib/agent-hub-model"

export interface HubPendingRun {
  id: string
  summary: string
  status: "waiting_approval" | "running"
}

export interface ResearchAgentHubProps {
  agents: HubAgent[]
  selectedId: string | null
  onSelect: (id: string) => void
  runtimes: HubRuntime[]
  skills: HubSkill[]
  plugins: HubPlugin[]
  packs?: HubPack[]
  history?: HubRun[]
  onChange: (id: string, patch: Partial<HubDraft>) => void
  onSave: (id: string) => void
  saveState?: "clean" | "dirty" | "saving" | "error"
  error?: string
  notice?: string
  loading?: boolean
  onCreate?: (data: HubCreation) => void
  onAction?: (action: HubAction, id: string) => void
  onRun?: (run: HubRun) => void
  onSkill?: (id: string) => void
  /** Open the full skill dialog directly when a mounted skill chip is clicked. */
  onSkillOpen?: (id: string) => void
  onConfigure?: (id: string) => void
  onReviewPermissions?: (id: string) => void
  pendingRuns?: HubPendingRun[]
  onApproveRun?: (runId: string) => void
  onAbortRun?: (runId: string) => void
  inspectorTitle?: string
  inspectorContent?: string
  onCloseInspector?: () => void
  activeView?: "team" | "office"
  onActiveViewChange?: (view: "team" | "office") => void
  /** 为 true 时隐藏内置顶行，由 ResearchWorkbench 统一在顶栏正中呈现「团队配置 | 科研办公室」药丸。 */
  hideHeader?: boolean
  officeSlot?: React.ReactNode
  assembledPreview?: string
  className?: string
  ref?: React.Ref<HTMLDivElement>
  snippets?: { label: string; text: string }[]
}
const sections = {
  builtin: "内置科研团队",
  external: "外部协作 Agent",
  custom: "自定义分身",
} as const
const statusLabels = {
  idle: "空闲",
  running: "运行中",
  waiting_approval: "等待审批",
  error: "错误",
}
const dots = {
  idle: "bg-muted-foreground",
  running: "bg-info motion-safe:animate-pulse motion-reduce:animate-none",
  waiting_approval:
    "bg-warning motion-safe:animate-pulse motion-reduce:animate-none",
  error: "bg-destructive",
}
const tones = [
  "text-chart-1",
  "text-chart-2",
  "text-chart-3",
  "text-chart-4",
  "text-chart-5",
]
const health = { ready: "就绪", "missing-key": "待配密钥", offline: "离线" }
const snippets = [
  {
    label: "出处铁律",
    text: "所有学术结论须列出来源与原文页码。不确定的内容标注为待核实。",
  },
  {
    label: "批判审查模式",
    text: "区分观察、假设与推论，列出反例并说明证据局限。",
  },
  {
    label: "PRISMA 文献流程",
    text: "记录检索式、筛选标准、排除理由和最终纳入文献。",
  },
  { label: "物理量纲检查", text: "在计算和比较前逐项检查物理量的单位与量纲。" },
]
const panel = "grid min-w-0 gap-3 rounded-2xl border border-border/75 bg-card p-4 shadow-2xs"
const note = "text-xs text-muted-foreground"
function Mark({ agent, large }: { agent: HubAgent; large?: boolean }) {
  const status = agent.status ?? "idle"
  return (
    <span
      title={statusLabels[status]}
      className={cn(
        "relative grid shrink-0 place-items-center rounded-xl border border-border/60 bg-muted/70",
        large ? "size-11" : "size-8",
        tones[(agent.tone ?? 1) - 1],
      )}
    >
      <Sparkle aria-hidden="true" className={large ? "size-6" : "size-4"} />
      <span
        className={cn(
          "absolute right-0 bottom-0 size-2 rounded-full ring-2 ring-card",
          dots[status],
        )}
      />
      <span className="sr-only">{statusLabels[status]}</span>
    </span>
  )
}
function RuntimeSelect({
  value,
  runtimes,
  change,
}: {
  value: string
  runtimes: HubRuntime[]
  change: (value: HubRuntime["id"]) => void
}) {
  const [open, setOpen] = React.useState(false)
  const container = usePortalContainer()
  const active = runtimes.find((r) => r.id === value)
  return (
    <Popover modal={false} open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="运行底座"
          className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-border/80 bg-card px-3 text-xs font-medium text-card-foreground shadow-2xs outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              active?.available ? "bg-success" : "bg-warning"
            )}
          />
          <span className="truncate">
            {active ? active.label : value || "选择底座"}
          </span>
          <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      {container ? (
        <PopoverContent
          container={container}
          align="end"
          aria-label="切换运行底座"
          className="pointer-events-auto grid w-64 gap-1 rounded-xl border border-border/80 bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          {runtimes.map((r) => {
            const selected = r.id === value
            return (
              <button
                key={r.id}
                type="button"
                disabled={!r.available}
                onClick={() => {
                  change(r.id)
                  setOpen(false)
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                  !r.available
                    ? "cursor-not-allowed opacity-60"
                    : selected
                      ? "bg-accent font-medium text-accent-foreground"
                      : "cursor-pointer hover:bg-muted"
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-foreground">{r.label}</span>
                  {!r.available && r.reason ? (
                    <span className="block truncate text-muted-foreground">
                      {r.reason}
                    </span>
                  ) : null}
                </span>
                {selected ? (
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                ) : null}
              </button>
            )
          })}
        </PopoverContent>
      ) : null}
    </Popover>
  )
}
function Drawer({
  label,
  children,
  trigger,
}: {
  label: string
  children: (close: () => void) => React.ReactNode
  trigger: React.ReactElement
}) {
  const [open, setOpen] = React.useState(false)
  const container = usePortalContainer()
  return (
    <Dialog.Root modal={false} open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      {container && (
        <Dialog.Portal container={container}>
          <Dialog.Content
            aria-describedby={undefined}
            className="pointer-events-auto absolute inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col gap-4 overflow-y-auto border-l bg-background p-5 text-foreground shadow-lg"
          >
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className="text-lg font-semibold">
                {label}
              </Dialog.Title>
              <Dialog.Close asChild>
                <Button variant="ghost" size="icon-sm" aria-label="关闭面板">
                  <X />
                </Button>
              </Dialog.Close>
            </div>
            {children(() => setOpen(false))}
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  )
}
function CreateForm({
  p,
  close,
}: {
  p: ResearchAgentHubProps
  close: () => void
}) {
  const [runtime, setRuntime] = React.useState<HubRuntime["id"] | undefined>(
    () => p.runtimes.find((r) => r.available)?.id,
  )
  const [templateId, setTemplateId] = React.useState("")
  const selectedRuntime = runtime ?? p.runtimes.find((r) => r.available)?.id
  const hasAvailableRuntime = p.runtimes.some((r) => r.available)
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        const name = String(fd.get("name")).trim()
        const role = String(fd.get("role")).trim()
        const prompt = String(fd.get("prompt") ?? "").trim()
        if (!selectedRuntime || !name || !role) return
        p.onCreate?.({
          name,
          role,
          runtime: selectedRuntime,
          ...(prompt ? { prompt } : {}),
          ...(templateId ? { templateId } : {}),
        })
        close()
      }}
    >
      <label className="grid gap-1 text-xs font-medium text-muted-foreground">
        分身名称
        <Input required name="name" pattern=".*\S.*" placeholder="如：物理量纲审计员" />
      </label>
      <label className="grid gap-1 text-xs font-medium text-muted-foreground">
        专业职责定位
        <Input required name="role" pattern=".*\S.*" placeholder="如：专门检查公式量纲一致性与物理边界条件" />
      </label>
      <label className="grid gap-1 text-xs font-medium text-muted-foreground">
        系统提示词（可选，留空将沿用模板或职责定位）
        <Textarea
          name="prompt"
          rows={4}
          placeholder="填写该分身的角色设定、输出规范与验收标记…"
        />
      </label>
      <div className="grid gap-1 text-xs font-medium text-muted-foreground">
        <span>初始运行底座</span>
        <div>
          <RuntimeSelect
            value={selectedRuntime ?? ""}
            runtimes={p.runtimes}
            change={setRuntime}
          />
        </div>
        {!hasAvailableRuntime ? (
          <p role="alert" className="text-xs text-warning">
            当前未探测到可用运行底座（请确认后端已加载最新版本并刷新重试）。
          </p>
        ) : null}
      </div>
      <div className="grid gap-1.5 text-xs font-medium text-muted-foreground">
        <span>克隆起始模板</span>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "", name: "空白智能体" },
            ...p.agents.map((item) => ({ id: item.id, name: item.name })),
          ].map((tpl) => {
            const active = templateId === tpl.id
            return (
              <button
                key={tpl.id || "__blank"}
                type="button"
                aria-pressed={active}
                onClick={() => setTemplateId(tpl.id)}
                className={cn(
                  "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {tpl.name}
              </button>
            )
          })}
        </div>
      </div>
      <Button disabled={!selectedRuntime} type="submit">
        创建智能体分身
      </Button>
    </form>
  )
}
interface Row extends TokenSuggestion {
  meta: string
  dot: string
}
function CapabilityInput({
  ids,
  rows,
  type,
  label,
  change,
  detail,
  activate,
}: {
  ids: string[]
  rows: Row[]
  type: string
  label: string
  change: (ids: string[]) => void
  detail: (id: string, close: () => void) => React.ReactNode
  activate?: ((id: string) => void) | undefined
}) {
  const [draft, setDraft] = React.useState<TokenInputValue>([])
  const [active, setActive] = React.useState<{
    id: string
    el: HTMLElement
  } | null>(null)
  const anchor = React.useRef<HTMLElement | null>(null)
  const container = usePortalContainer()
  const values = (v: TokenInputValue) => [
    ...new Set(
      v.flatMap((t) =>
        typeof t === "string" || t.type !== type ? [] : [t.value],
      ),
    ),
  ]
  const equal = (a: string[], b: string[]) =>
    a.length === b.length && a.every((id, i) => id === b[i])
  const value = equal(values(draft), ids)
    ? draft
    : ids.map((id) => ({
        id: `${type}:${id}`,
        type,
        value: id,
        label: rows.find((row) => row.id === id)?.label ?? id,
      }))
  const close = () => setActive(null)
  return (
    <Popover
      modal={false}
      open={!!active && ids.includes(active.id)}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <PopoverAnchor virtualRef={anchor as React.RefObject<HTMLElement>} />
      <div className="rounded-lg border bg-background p-2 focus-within:ring-2 focus-within:ring-ring">
        <TokenInput
          tokensOnly
          dedupe
          value={value}
          renderToken={(token) => {
            const row = rows.find((item) => item.id === token.value)
            return (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    row?.dot ?? "bg-muted-foreground",
                  )}
                />
                <span className="truncate">{row?.label ?? token.label}</span>
                <span className="sr-only">{row?.meta}</span>
              </>
            )
          }}
          aria-label={label}
          placeholder={`搜索${label}，回车挂载…`}
          menuClassName="pointer-events-auto"
          onTokenClick={(token, el) => {
            if (activate) {
              activate(token.value)
              return
            }
            anchor.current = el
            setActive({ id: token.value, el })
          }}
          onValueChange={(next) => {
            setDraft(next)
            const nextIds = values(next).filter(
              (id) => ids.includes(id) || rows.some((row) => row.id === id),
            )
            if (!equal(nextIds, ids)) change(nextIds)
          }}
          triggers={[
            {
              char: "",
              openOnFocus: true,
              type,
              items: rows,
              title: label,
              emptyState: "没有匹配的候选项",
              renderItem: (item) => {
                const row = item as Row
                return (
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn("size-2 shrink-0 rounded-full", row.dot)}
                      />
                      <span className="truncate font-medium">{row.label}</span>
                      <span className="ml-auto shrink-0 rounded bg-muted px-1 text-xs">
                        {row.meta}
                      </span>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {row.description}
                    </span>
                  </span>
                )
              },
            },
          ]}
        />
      </div>
      {container && active && (
        <PopoverContent
          container={container}
          aria-label={`${label}详情`}
          className="pointer-events-auto max-w-full"
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            if (active.el.isConnected) active.el.focus()
          }}
        >
          {detail(active.id, close)}
        </PopoverContent>
      )}
    </Popover>
  )
}
function Prompt({
  agent: a,
  p,
}: {
  agent: HubAgent
  p: ResearchAgentHubProps
}) {
  const change = (prompt: string) => p.onChange(a.id, { prompt })
  const tab =
    "rounded-md px-3 py-1.5 text-sm data-[state=active]:bg-muted focus-visible:outline-ring"
  const editor = React.useRef<HTMLTextAreaElement>(null)
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">系统提示词</h3>
        <Drawer
          label="完整系统提示词"
          trigger={
            <Button type="button" size="sm" variant="ghost">
              展开完整编辑 <ArrowUpRight />
            </Button>
          }
        >
          {() => (
            <Tabs.Root
              defaultValue="edit"
              className="flex min-h-0 flex-1 flex-col gap-4"
            >
              <Tabs.List
                aria-label="提示词视图"
                className="flex gap-1 border-b pb-2"
              >
                <Tabs.Trigger value="edit" className={tab}>
                  编辑 Markdown
                </Tabs.Trigger>
                <Tabs.Trigger value="preview" className={tab}>
                  最终拼装预览
                </Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content
                value="edit"
                className="flex min-h-0 flex-1 flex-col gap-3"
              >
                <div className="flex flex-wrap gap-2">
                  {(p.snippets ?? snippets).map((s) => (
                    <Button
                      key={s.label}
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        const el = editor.current
                        if (!el) return
                        const start = el.selectionStart,
                          end = el.selectionEnd
                        const insert = `\n${s.text}\n`
                        change(
                          a.prompt.slice(0, start) +
                            insert +
                            a.prompt.slice(end),
                        )
                        requestAnimationFrame(() => {
                          if (el.isConnected) {
                            el.focus()
                            el.setSelectionRange(
                              start + insert.length,
                              start + insert.length,
                            )
                          }
                        })
                      }}
                    >
                      <Plus />
                      {s.label}
                    </Button>
                  ))}
                </div>
                <Textarea
                  aria-label="完整 Markdown 提示词"
                  ref={editor}
                  value={a.prompt}
                  onChange={(e) => change(e.target.value)}
                  className="min-h-48 flex-1"
                />
              </Tabs.Content>
              <Tabs.Content
                value="preview"
                className="min-h-0 flex-1 overflow-auto"
              >
                <p className={note}>
                  {p.assembledPreview === undefined
                    ? "当前草稿的装配结构预览"
                    : "运行时装配上下文"}
                </p>
                <pre className="mt-3 whitespace-pre-wrap break-words text-sm">
                  {p.assembledPreview ?? promptPreview(a, p.skills)}
                </pre>
              </Tabs.Content>
            </Tabs.Root>
          )}
        </Drawer>
      </div>
      <Textarea
        aria-label="系统提示词"
        rows={5}
        value={a.prompt}
        onChange={(e) => change(e.target.value)}
        className="field-sizing-fixed"
      />
      <p className="text-right text-xs text-muted-foreground tabular-nums">
        {Array.from(a.prompt).length} 字符 · 约{" "}
        {Math.ceil(Array.from(a.prompt).length / 3)} Token（估算）
      </p>
    </section>
  )
}
function Editor({
  agent: a,
  p,
}: {
  agent: HubAgent
  p: ResearchAgentHubProps
}) {
  const change = (patch: Partial<HubDraft>) => p.onChange(a.id, patch)
  const container = usePortalContainer()
  const [actions, setActions] = React.useState(false)
  const [confirm, setConfirm] = React.useState<"delete" | "reset" | null>(null)
  const doAction = (act: HubAction) => {
    setActions(false)
    setConfirm(null)
    p.onAction?.(act, a.id)
  }
  const categories = [...new Set(p.skills.map((s) => s.category))].sort()
  const skillRows = p.skills.map((s) => ({
    ...s,
    meta: s.category,
    dot:
      ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"][
        categories.indexOf(s.category) % 5
      ] ?? "bg-muted-foreground",
    keywords: [s.description, s.category, s.id, ...(s.tags ?? [])],
  }))
  const pluginRows = p.plugins.map((s) => ({
    ...s,
    meta: `${s.kind === "mcp" ? "MCP" : "插件"} · ${health[s.status]}`,
    dot:
      s.status === "ready"
        ? "bg-success"
        : s.status === "offline"
          ? "bg-muted-foreground"
          : "bg-warning",
    keywords: [s.kind, s.id, s.description ?? "", health[s.status]],
  }))
  return (
    <div className="grid min-w-0 content-start gap-4 p-4 @3xl/agents:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Mark agent={a} large />
          <div className="grid min-w-0 gap-1">
            <Input
              aria-label="成员名称"
              value={a.name}
              onChange={(e) => change({ name: e.target.value })}
            />
            <span className="truncate font-mono text-xs text-muted-foreground">
              @{a.id}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RuntimeSelect
            value={a.runtime}
            runtimes={p.runtimes}
            change={(runtime) => change({ runtime })}
          />
          <Button
            size="sm"
            disabled={
              !p.onAction ||
              !p.runtimes.some((r) => r.id === a.runtime && r.available)
            }
            onClick={() => doAction("chat")}
          >
            去对话 <ArrowUpRight />
          </Button>
          <Popover
            open={actions}
            onOpenChange={(v) => {
              setActions(v)
              setConfirm(null)
            }}
            modal={false}
          >
            <PopoverTrigger asChild>
              <Button
                size="icon-sm"
                variant="outline"
                disabled={!p.onAction}
                aria-label="更多成员操作"
              >
                <Ellipsis />
              </Button>
            </PopoverTrigger>
            {container && (
              <PopoverContent
                align="end"
                aria-label="成员操作"
                className="pointer-events-auto grid gap-1"
              >
                {confirm ? (
                  <>
                    <p className="text-sm">
                      {confirm === "delete"
                        ? "删除这个自定义分身？"
                        : "用内置默认配置替换当前配置？"}
                    </p>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => doAction(confirm)}
                    >
                      确认{confirm === "delete" ? "删除" : "恢复"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirm(null)}
                    >
                      取消
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" onClick={() => doAction("clone")}>
                      克隆为新智能体
                    </Button>
                    <Button variant="ghost" onClick={() => doAction("export")}>
                      导出为 Markdown
                    </Button>
                    {a.kind === "builtin" && a.isModified && (
                      <Button
                        variant="ghost"
                        onClick={() => setConfirm("reset")}
                      >
                        恢复默认
                      </Button>
                    )}
                    {a.kind === "custom" && (
                      <Button
                        variant="ghost"
                        onClick={() => setConfirm("delete")}
                      >
                        删除
                      </Button>
                    )}
                  </>
                )}
              </PopoverContent>
            )}
          </Popover>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground tabular-nums">
        <Badge variant="secondary">{a.role || "未设置角色定位"}</Badge>
        <span>Token 消耗 · {a.stats?.tokens.toLocaleString() ?? "未统计"}</span>
        <span>累计任务 · {a.stats?.tasks.toLocaleString() ?? "未统计"}</span>
        {a.stats?.demo ? <Badge variant="outline">演示统计</Badge> : null}
      </div>
      {a.permissionsMapped === false ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs text-foreground"
        >
          <span className="flex items-center gap-2">
            <ShieldAlert aria-hidden="true" className="size-4 shrink-0 text-warning" />
            <span>该外部导入分身包含待人工确认的权限映射，复核后方可正式启用。</span>
          </span>
          {p.onReviewPermissions ? (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => p.onReviewPermissions?.(a.id)}
            >
              已核对权限，确认复核
            </Button>
          ) : null}
        </div>
      ) : null}
      {p.pendingRuns && p.pendingRuns.length > 0 ? (
        <div className="grid gap-2">
          {p.pendingRuns.map((run) => (
            <div
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-xs shadow-2xs"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-card-foreground">
                {run.summary}
              </span>
              <div className="flex items-center gap-1.5">
                {run.status === "waiting_approval" && p.onApproveRun ? (
                  <Button
                    type="button"
                    size="xs"
                    onClick={() => p.onApproveRun?.(run.id)}
                  >
                    批准运行
                  </Button>
                ) : null}
                {p.onAbortRun ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => p.onAbortRun?.(run.id)}
                  >
                    取消运行
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
      <Prompt agent={a} p={p} />
      <section className={panel}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">
            技能 <span className={note}>Skills</span>
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            已挂 {a.skills.length} 项
          </span>
        </div>
        <CapabilityInput
          label="技能"
          type="skill"
          ids={a.skills}
          rows={skillRows}
          change={(skills) => change({ skills })}
          activate={p.onSkillOpen}
          detail={(id, close) => {
            const s = p.skills.find((x) => x.id === id)
            return (
              <div className="grid min-w-0 gap-2 break-words text-sm">
                <strong>{s?.label ?? id}</strong>
                <p>{s?.description ?? "目录中没有该技能"}</p>
                {!!s?.dependencies?.length && (
                  <p>依赖：{s.dependencies.join("、")}</p>
                )}
                {!!s?.missingDependencies?.length && (
                  <p className="rounded-md bg-warning/15 p-2">
                    缺少依赖：{s.missingDependencies.join("、")}
                  </p>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!p.onSkill || !s}
                  onClick={() => {
                    close()
                    p.onSkill?.(id)
                  }}
                >
                  查看完整 SKILL.md
                </Button>
              </div>
            )
          }}
        />
        {!!p.packs?.length && (
          <div className="flex flex-wrap items-center gap-2">
            <span className={note}>快捷技能包</span>
            {p.packs.map((pack) => {
              const next = mergePack(a.skills, pack.skills, p.skills)
              return (
                <Button
                  key={pack.id}
                  size="xs"
                  variant="outline"
                  disabled={next.length === a.skills.length}
                  onClick={() => change({ skills: next })}
                >
                  <Plus />
                  {pack.label}
                </Button>
              )
            })}
          </div>
        )}
      </section>
      <section className={panel}>
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <h3 className="font-semibold">插件与 MCP</h3>
          <span className={note}>点击已挂载标签调整权限</span>
        </div>
        <CapabilityInput
          label="插件与 MCP"
          type="plugin"
          ids={a.plugins}
          rows={pluginRows}
          change={(plugins) => change(withPlugins(a, plugins))}
          detail={(id, close) => {
            const plugin = p.plugins.find((x) => x.id === id)
            return (
              <PermissionEditor
                name={plugin?.label ?? id}
                value={a.permissions[id] ?? "ask"}
                onChange={(mode) =>
                  change({ permissions: { ...a.permissions, [id]: mode } })
                }
                hint={plugin ? health[plugin.status] : "不在当前目录"}
                {...(plugin?.status === "missing-key" && p.onConfigure
                  ? {
                      onConfigure: () => {
                        close()
                        p.onConfigure?.(id)
                      },
                    }
                  : {})}
              />
            )
          }}
        />
      </section>
      <section className="grid min-w-0 gap-2">
        <h3 className="text-sm font-semibold">近期执行记录</h3>
        {p.history?.length ? (
          <ul className="divide-y rounded-lg border px-3">
            {p.history.map((run) => (
              <li
                key={run.id}
                className="flex min-w-0 flex-wrap items-center gap-2 py-2"
              >
                <span className="text-xs text-muted-foreground tabular-nums">
                  {run.date}
                </span>
                <span
                  title={run.title}
                  className="min-w-0 flex-1 truncate text-sm"
                >
                  {run.title}
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={!p.onRun}
                  onClick={() => p.onRun?.(run)}
                >
                  {run.action === "log" ? "运行日志" : "查看对话"}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={note}>这个成员还没有执行记录。</p>
        )}
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span
          role="status"
          className="text-xs text-muted-foreground tabular-nums"
        >
          {p.saveState === "saving"
            ? "正在保存…"
            : p.saveState === "error"
              ? p.error || "保存失败，请重试"
              : p.saveState === "dirty"
                ? "有未保存的更改"
                : `已保存 v${a.revision}`}{" "}
          · 对新开会话生效，当前会话保持原预设
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={
            !a.name.trim() ||
            (p.saveState !== "dirty" && p.saveState !== "error")
          }
          onClick={() => p.onSave(a.id)}
        >
          保存配置
        </Button>
      </footer>
    </div>
  )
}
export function ResearchAgentHub(p: ResearchAgentHubProps) {
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null)
  const [localView, setLocalView] = React.useState<"team" | "office">("team")
  const inherited = usePortalContainer()
  const a = p.agents.find((agent) => agent.id === p.selectedId)
  const currentView = p.activeView ?? localView
  const canShowOffice = p.officeSlot !== undefined || p.onActiveViewChange !== undefined

  const switchView = (next: "team" | "office") => {
    setLocalView(next)
    p.onActiveViewChange?.(next)
  }

  return (
    <div
      ref={p.ref}
      data-slot="research-agent-hub"
      className={cn(
        "@container/agents relative isolate flex h-full min-h-0 min-w-0 flex-col bg-background text-foreground",
        p.className,
      )}
    >
      <div
        ref={setRoot}
        data-slot="agent-overlay-root"
        className="pointer-events-none absolute inset-0 z-50"
      />
      <PortalContainerProvider container={inherited ?? root}>
        {!p.hideHeader ? (
          <div className="grid h-11 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-border/60 px-3">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate text-sm font-medium text-foreground">科研智能体团队</h2>
              <Badge variant="outline">{p.agents.length} 名成员</Badge>
            </div>

            <div className="flex justify-center">
              <div
                role="tablist"
                aria-label="智能体视图"
                className="inline-flex h-8 items-center rounded-full border border-border/60 bg-muted/85 p-0.5 text-xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentView === "team"}
                  onClick={() => switchView("team")}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center rounded-full px-3.5 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                    currentView === "team"
                      ? "bg-card text-card-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  团队配置
                </button>
                <button
                  type="button"
                  role="tab"
                  disabled={!canShowOffice}
                  aria-selected={currentView === "office"}
                  onClick={() => switchView("office")}
                  className={cn(
                    "inline-flex h-7 items-center rounded-full px-3.5 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                    !canShowOffice
                      ? "cursor-not-allowed text-muted-foreground/50"
                      : currentView === "office"
                        ? "cursor-pointer bg-card text-card-foreground shadow-2xs"
                        : "cursor-pointer text-muted-foreground hover:text-foreground"
                  )}
                >
                  科研办公室
                </button>
              </div>
            </div>

            <div />
          </div>
        ) : null}

        {p.notice ? (
          <div
            role="status"
            className="flex items-start gap-2 border-b border-warning/35 bg-warning/10 px-4 py-2 text-xs text-foreground"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
            <span className="min-w-0 break-words">{p.notice}</span>
          </div>
        ) : null}

        {currentView === "office" && p.officeSlot ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{p.officeSlot}</div>
        ) : p.loading ? (
          <div role="status" className="grid gap-3 p-4">
            <span className="sr-only">正在加载团队配置</span>
            <Skeleton className="h-12 w-1/2" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 min-w-0 overflow-y-auto @3xl/agents:grid-cols-[minmax(12.5rem,16rem)_minmax(0,1fr)]">
            <nav
              aria-label="团队成员"
              className="flex min-w-0 items-center gap-2 overflow-x-auto border-b border-border/60 bg-muted/25 p-3 @3xl/agents:flex-col @3xl/agents:items-stretch @3xl/agents:border-r @3xl/agents:border-b-0"
            >
              {(Object.keys(sections) as (keyof typeof sections)[]).map(
                (kind) => {
                  const group = p.agents.filter((x) => x.kind === kind)
                  return (
                    group.length > 0 && (
                      <div key={kind} className="flex gap-1 @3xl/agents:grid">
                        <h3 className="sr-only text-xs font-medium text-muted-foreground @3xl/agents:not-sr-only @3xl/agents:px-2 @3xl/agents:py-1.5">
                          {sections[kind]}
                        </h3>
                        {group.map((agent) => {
                          const selected = agent.id === p.selectedId
                          return (
                            <button
                              type="button"
                              key={agent.id}
                              aria-current={selected ? "true" : undefined}
                              title={`${agent.name} · ${agent.role}`}
                              onClick={() => p.onSelect(agent.id)}
                              className={cn(
                                "flex h-12 min-w-0 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                                selected
                                  ? "bg-card text-card-foreground shadow-2xs ring-1 ring-border/80"
                                  : "hover:bg-muted/80"
                              )}
                            >
                              <Mark agent={agent} />
                              <span className="sr-only min-w-0 flex-1 @3xl/agents:not-sr-only">
                                <span className="block truncate text-sm font-medium">
                                  {agent.name}
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {agent.role}
                                </span>
                              </span>
                              {agent.runtime !== "dsh-native" && (
                                <span className="hidden rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground @3xl/agents:block">
                                  {agent.runtime === "codex" ? "Codex" : "Claude"}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )
                  )
                },
              )}
              <div className="pt-1">
                <Drawer
                  label="自建智能体"
                  trigger={
                    <Button disabled={!p.onCreate} variant="outline" size="sm">
                      <Plus />
                      自建智能体
                    </Button>
                  }
                >
                  {(close) => <CreateForm p={p} close={close} />}
                </Drawer>
              </div>
            </nav>
            {a ? (
              <Editor key={a.id} agent={a} p={p} />
            ) : (
              <Empty>
                <EmptyTitle>
                  {p.agents.length ? "选择团队成员" : "团队中暂无成员"}
                </EmptyTitle>
                <EmptyDescription>
                  选择或创建智能体以编辑预设。
                </EmptyDescription>
              </Empty>
            )}
          </div>
        )}

        {p.inspectorContent ? (
          <div
            role="dialog"
            aria-label={p.inspectorTitle ?? "详情查看器"}
            className="pointer-events-auto absolute inset-y-0 right-0 z-40 flex w-full max-w-lg flex-col border-l border-border/80 bg-popover p-4 text-popover-foreground shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
              <strong className="truncate text-sm font-semibold">
                {p.inspectorTitle ?? "详情查看器"}
              </strong>
              {p.onCloseInspector ? (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label="关闭详情查看器"
                  onClick={p.onCloseInspector}
                >
                  <X />
                </Button>
              ) : null}
            </div>
            <pre className="mt-3 min-h-0 flex-1 overflow-auto rounded-xl border border-border/60 bg-muted/40 p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-words text-foreground">
              {p.inspectorContent}
            </pre>
          </div>
        ) : null}
      </PortalContainerProvider>
    </div>
  )
}
