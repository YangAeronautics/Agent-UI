"use client"

import * as React from "react"

import {
  AgentSessionHistory,
  type AgentSessionHistoryFilter,
  type AgentSessionHistoryItem,
} from "@/registry/blocks/session/agent-session-history"
import { SessionSearch, type SessionSearchHit } from "@/registry/blocks/session/session-search"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

const BASE_SESSIONS: AgentSessionHistoryItem[] = [
  {
    id: "s-5102",
    title: "重构配额窗口聚合逻辑",
    status: "running",
    folderPath: "ShadcnUI/registry-web",
    model: "claude-sonnet-4.5",
    client: "Claude Code",
    updatedAt: "2 分钟前",
    tokens: 486_200,
    cost: 3.42,
    contextPercent: 78,
    runningRecently: true,
  },
  {
    id: "s-5094",
    title: "设计令牌暗色对比度复核",
    status: "verifying",
    folderPath: "ShadcnUI/registry-web",
    model: "claude-opus-4.1",
    client: "Claude Code",
    updatedAt: "26 分钟前",
    tokens: 208_450,
    cost: 5.76,
    contextPercent: 92,
  },
  {
    id: "s-5088",
    title: "排查 CI 缓存命中率下降",
    status: "waiting",
    folderPath: "infra/ci",
    model: "gpt-5.1-codex",
    client: "Codex",
    updatedAt: "48 分钟前",
    tokens: 312_800,
    cost: 2.18,
    contextPercent: 54,
  },
  {
    id: "s-5071",
    title: "整理本周请求账本并标注重试",
    status: "idle",
    folderPath: "infra/ci",
    model: "gpt-5.1-codex-mini",
    client: "Codex",
    updatedAt: "3 小时前",
    tokens: 96_300,
    cost: 0.38,
    contextPercent: 22,
  },
  {
    id: "s-5060",
    title: "论文图注抽取回归与失误样本归类",
    status: "idle",
    folderPath: "research/figure-ocr",
    model: "gemini-3-pro",
    client: "Antigravity",
    updatedAt: "昨天 21:40",
    tokens: 268_400,
    cost: 1.92,
    contextPercent: 44,
  },
  {
    id: "s-5042",
    title: "校准趋势折线采样与缺测断点",
    status: "idle",
    folderPath: "research/figure-ocr",
    model: "gemini-3-pro",
    client: "Antigravity",
    updatedAt: "昨天 16:05",
    tokens: 121_700,
    cost: 0.82,
    contextPercent: null,
  },
]

const MODELS = Array.from(
  new Set(BASE_SESSIONS.map((item) => item.model).filter((model): model is string => Boolean(model)))
)

const INITIAL_FILTER: AgentSessionHistoryFilter = { range: "all", query: "", model: null }

/** 受控筛选的真实形态：过滤发生在调用方，组件只负责显示与回传 */
function applyFilter(
  items: AgentSessionHistoryItem[],
  filter: AgentSessionHistoryFilter
): AgentSessionHistoryItem[] {
  const needle = filter.query.trim().toLowerCase()
  const recentIds = new Set(items.slice(0, 4).map((item) => item.id))
  return items.filter((item) => {
    if (filter.range === "active" && item.status === "idle") return false
    if (filter.range === "recent" && !recentIds.has(item.id)) return false
    if (filter.model && item.model !== filter.model) return false
    if (!needle) return true
    return [item.title, item.model, item.client, item.folderPath]
      .filter((value): value is string => Boolean(value))
      .some((value) => value.toLowerCase().includes(needle))
  })
}

function HistoryDemo() {
  const [filter, setFilter] = React.useState<AgentSessionHistoryFilter>(INITIAL_FILTER)
  const [sessions, setSessions] = React.useState<AgentSessionHistoryItem[]>(BASE_SESSIONS)
  const [selectedId, setSelectedId] = React.useState<string | undefined>("s-5102")
  const [lastAction, setLastAction] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const visible = React.useMemo(() => applyFilter(sessions, filter), [sessions, filter])

  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <AgentSessionHistory
        agent="claude"
        sessions={visible}
        filter={filter}
        onFilterChange={setFilter}
        modelOptions={MODELS}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onResume={(id) => setLastAction(`已请求恢复 ${id}`)}
        onDelete={(id) => {
          setSessions((current) => current.filter((item) => item.id !== id))
          setLastAction(`已删除 ${id}`)
        }}
        loading={loading}
        actions={
          <div className="flex items-center gap-1">
            <Button
              size="xs"
              variant={loading ? "secondary" : "outline"}
              onClick={() => setLoading((value) => !value)}
            >
              骨架
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setSessions(BASE_SESSIONS)
                setFilter(INITIAL_FILTER)
                setSelectedId("s-5102")
                setLastAction(null)
              }}
            >
              重置
            </Button>
          </div>
        }
      />
      <p className="text-xs text-muted-foreground">
        {lastAction ?? "点目录头折叠、点标题选中、右侧图标恢复或删除；筛选与搜索由调用方过滤后回灌。"}
      </p>
    </div>
  )
}

interface RawHit extends Omit<SessionSearchHit, "match"> {
  /** 用来在片段里定位命中区间，避免手数下标 */
  term: string
}

const RAW_HITS: RawHit[] = [
  {
    sessionId: "s-5102",
    title: "重构配额窗口聚合逻辑",
    agent: "claude",
    role: "assistant",
    snippet: "把 quota_window 的聚合从逐条 reduce 改成一次遍历，并在配额窗口 70% 阈值处再取一次快照。",
    at: "12 月 11 日 10:24",
    term: "配额窗口",
  },
  {
    sessionId: "s-5088",
    title: "排查 CI 缓存命中率下降",
    agent: "codex",
    role: "user",
    snippet: "上周缓存命中率从 82% 掉到 61%，先确认是不是配额窗口口径变了，再查 pnpm store 复用。",
    at: "12 月 11 日 09:41",
    term: "配额窗口",
  },
  {
    sessionId: "s-5060",
    title: "论文图注抽取回归与失误样本归类",
    agent: "antigravity",
    role: "system",
    snippet: "子 Agent 汇总：失败样本集中在跨页图注，建议先补 12 条对照，再调图注切分阈值。",
    at: "昨天 21:12",
    term: "失败样本",
  },
  {
    sessionId: "s-5071",
    title: "整理本周请求账本并标注重试",
    agent: "codex",
    role: "assistant",
    snippet: "账本里 7 次重试全部来自同一个 429 窗口，已把这批请求按配额窗口重新分桶。",
    at: "昨天 17:03",
    term: "重试",
  },
]

const HITS: SessionSearchHit[] = RAW_HITS.map(({ term, ...hit }) => {
  const start = hit.snippet.indexOf(term)
  return start >= 0 ? { ...hit, match: { start, length: term.length } } : hit
})

function SearchDemo() {
  const [query, setQuery] = React.useState("配额窗口")
  const [opened, setOpened] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const needle = query.trim().toLowerCase()
  const results = React.useMemo(
    () =>
      HITS.filter(
        (hit) =>
          !needle ||
          hit.snippet.toLowerCase().includes(needle) ||
          hit.title.toLowerCase().includes(needle)
      ),
    [needle]
  )
  // 高亮跟着当前关键词走：换了词就不再标旧词，标不到就整段不高亮
  const highlighted = React.useMemo(
    () =>
      results.map((hit) => {
        if (!needle) return hit
        const start = hit.snippet.toLowerCase().indexOf(needle)
        return { ...hit, match: start >= 0 ? { start, length: needle.length } : undefined }
      }),
    [results, needle]
  )

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <SessionSearch
        query={query}
        onQueryChange={setQuery}
        results={loading ? [] : highlighted}
        loading={loading}
        activeId={opened ?? undefined}
        onOpenSession={(id) => setOpened(id)}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs text-muted-foreground">
          {opened ? `已打开会话 ${opened}` : "回车打开第一条命中，或点「打开会话」。"}
        </p>
        <Button
          size="xs"
          variant={loading ? "secondary" : "outline"}
          onClick={() => setLoading((value) => !value)}
        >
          骨架
        </Button>
      </div>
    </div>
  )
}

export const BATCH_SESSION_AGENT_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-agent-session-history",
    group: "L2 · 批量统计组件",
    navTitle: "单 Agent 会话历史",
    title: "单 Agent 会话历史 (Agent Session History)",
    sourceOrigin: "custom-block",
    registryName: "block-agent-session-history",
    sourcePath: "registry-web/registry/blocks/session/agent-session-history.tsx",
    description:
      "一个 Agent 的历史页：品牌头与四项汇总、受控时间范围/模型/搜索，按目录折叠分组的会话行，含恢复与删除操作、骨架与空态。",
    keywords: "agent session history folder group resume delete 会话 历史 目录 分组 恢复 删除",
    usageSnippet: `import { AgentSessionHistory } from "@/components/blocks/session/agent-session-history"

<AgentSessionHistory
  agent="claude"
  sessions={visibleSessions}
  filter={filter}
  onFilterChange={setFilter}
  selectedId={activeId}
  onSelect={setActiveId}
  onResume={resumeSession}
  onDelete={deleteSession}
/>`,
    render: () => <HistoryDemo />,
  },
  {
    id: "block-session-search",
    group: "L2 · 批量统计组件",
    navTitle: "会话全文检索",
    title: "会话全文检索 (Session Search)",
    sourceOrigin: "custom-block",
    registryName: "block-session-search",
    sourcePath: "registry-web/registry/blocks/session/session-search.tsx",
    description:
      "跨会话搜索：搜索框与命中数、按角色着色的结果卡、用 <mark> 标出后端返回的命中区间（越界自动不高亮），回车打开第一条。",
    keywords: "session search full-text highlight mark open 会话 检索 高亮 命中 打开",
    usageSnippet: `import { SessionSearch } from "@/components/blocks/session/session-search"

<SessionSearch
  query={query}
  onQueryChange={setQuery}
  results={hits}
  loading={pending}
  activeId={activeId}
  onOpenSession={openSession}
/>`,
    render: () => <SearchDemo />,
  },
]
