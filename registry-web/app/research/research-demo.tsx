"use client"

import * as React from "react"
import {
  ActivityIcon,
  BookOpenIcon,
  BotIcon,
  ChartColumnIcon,
  CheckIcon,
  CircleUserRoundIcon,
  CompassIcon,
  DownloadIcon,
  FileTextIcon,
  FlaskConicalIcon,
  FolderIcon,
  FolderOpenIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  LightbulbIcon,
  MessageCircleIcon,
  PanelLeftOpenIcon,
  PanelRightIcon,
  PenLineIcon,
  PlusIcon,
  PuzzleIcon,
  Share2Icon,
  SquarePenIcon,
  TableIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { AgentChatThread } from "@/registry/blocks/agent-ui/agent-chat-thread"
import {
  ComposerPanel,
  type ComposerAttachmentItem,
  type ComposerMcpServer,
  type ComposerPermissionMode,
  type ComposerTriggerSuggestion,
  type ComposerWorkspaceFolder,
} from "@/registry/blocks/agent-ui/composer-panel"
import { AiProfileCard } from "@/registry/blocks/agent-ui/ai-profile/ai-profile-card"
import { AgentsChartCard } from "@/registry/blocks/agent-ui/ai-profile/agents-chart-card"
import { DashboardSidebar } from "@/registry/blocks/agent-ui/ai-profile/dashboard-sidebar"
import { TokensChartCard } from "@/registry/blocks/agent-ui/ai-profile/tokens-chart-card"
import { SpotlightCard } from "@/registry/motion/surfaces/spotlight-card"
import { cn } from "@/registry/lib/utils"
import { Avatar, AvatarFallback } from "@/registry/ui/avatar"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/registry/ui/code-block"
import { Kbd } from "@/registry/ui/kbd"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/registry/ui/trace"

import {
  CHAT_LENSES,
  COLLAPSED_PROJECT_COUNT,
  CORRIDOR,
  PROJECTS,
  RAIL_APPS,
  RAIL_START,
  WORK_FILTERS,
  WORKS,
  buildThread,
  followUpReply,
  type Mode,
  type RailApp,
  type Screen,
  type ToolStage,
  type WorkFilter,
  type WorkId,
  type WorkItem,
} from "./research-data"

const RESEARCH_FOLDERS: ComposerWorkspaceFolder[] = [
  { id: "perovskite", prefix: "lab/", name: "钙钛矿界面稳定性", branch: "main" },
  { id: "humidity", prefix: "notes/", name: "湿度循环记录", branch: "eln" },
  { id: "manuscript", prefix: "draft/", name: "综述手稿", branch: "draft" },
]

const RESEARCH_SUGGESTIONS: ComposerTriggerSuggestion[] = [
  {
    id: "file-log",
    trigger: "@",
    kind: "file",
    label: "humidity-log.pdf",
    description: "湿度循环实验记录",
  },
  {
    id: "file-protocol",
    trigger: "@",
    kind: "file",
    label: "humidity-protocol.md",
    description: "对照协议",
  },
  {
    id: "file-section",
    trigger: "@",
    kind: "file",
    label: "section-03.md",
    description: "综述第三节",
  },
  {
    id: "agent-cite",
    trigger: "@",
    kind: "agent",
    label: "引用核对",
    description: "只保留能回到原文的句子",
  },
  {
    id: "cmd-evidence",
    trigger: "/",
    kind: "command",
    label: "evidence-table",
    description: "把互相矛盾的说法收成证据表",
  },
  {
    id: "cmd-protocol",
    trigger: "/",
    kind: "command",
    label: "write-protocol",
    description: "写对照，空着没测的量",
  },
  {
    id: "cmd-doubt",
    trigger: "/",
    kind: "command",
    label: "raise-doubt",
    description: "列出仍应质疑的判断",
  },
]

const PROFILE_NAV = [
  {
    label: "课题组",
    items: [
      { id: "home", label: "工作台", icon: LayoutDashboardIcon },
      { id: "profile", label: "贡献档案", icon: CircleUserRoundIcon },
      { id: "thread", label: "研究对话", icon: BotIcon },
      { id: "work", label: "实验记录", icon: ActivityIcon },
    ],
  },
]

const STAGES = ["构想", "证据", "实验", "质疑"] as const

export function ResearchDemo() {
  const [mode, setMode] = React.useState<Mode>("chat")
  const [screen, setScreen] = React.useState<Screen>("home")
  const [sidebarWanted, setSidebarWanted] = React.useState(true)
  const [mobileNav, setMobileNav] = React.useState(false)
  const [railOpen, setRailOpen] = React.useState(false)
  const [corridorOpen, setCorridorOpen] = React.useState(false)
  const [projectsOpen, setProjectsOpen] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const [projectId, setProjectId] = React.useState<string | null>("perovskite")
  const [composerStatus, setComposerStatus] = React.useState<"idle" | "streaming">("idle")
  const [permission, setPermission] = React.useState<ComposerPermissionMode>("auto")
  const [modelId, setModelId] = React.useState("anthropic/claude-4.5-sonnet")
  const [effort, setEffort] = React.useState(2)
  const [mcpServers, setMcpServers] = React.useState<ComposerMcpServer[]>([
    { id: "zotero", name: "Zotero 文献夹", initial: "Z", status: "connected", toolCount: 18, enabled: true },
    { id: "eln", name: "实验记录本", initial: "E", status: "connected", toolCount: 9, enabled: true },
    { id: "arxiv", name: "arXiv 检索", initial: "A", status: "connected", toolCount: 6, enabled: false },
  ])
  const [attachments, setAttachments] = React.useState<ComposerAttachmentItem[]>([])
  const [lens, setLens] = React.useState<string | null>(null)
  const [workFilter, setWorkFilter] = React.useState<WorkFilter>("推荐")
  const [navId, setNavId] = React.useState("new")
  const [dockedApp, setDockedApp] = React.useState<string | null>(null)
  const [threadPrompt, setThreadPrompt] = React.useState("")
  const [threadFile, setThreadFile] = React.useState(false)
  const [toolStage, setToolStage] = React.useState<ToolStage>("approval")
  const [replaySeed, setReplaySeed] = React.useState(0)
  const [extras, setExtras] = React.useState<ReturnType<typeof buildThread>>([])
  const [pendingFollow, setPendingFollow] = React.useState<string | null>(null)
  const [taskId, setTaskId] = React.useState<WorkId>("humidity")
  const [noteOpen, setNoteOpen] = React.useState(false)
  const [notes, setNotes] = React.useState<Partial<Record<WorkId, string>>>({})
  const [noteDraft, setNoteDraft] = React.useState("")
  const [copiedShare, setCopiedShare] = React.useState(false)
  const settleTimer = React.useRef<number | null>(null)

  const desktopOpen = sidebarWanted && !railOpen
  const mobileOpen = mobileNav && !railOpen
  const task = WORKS.find((item) => item.id === taskId) ?? WORKS[0]
  const visibleWorks =
    workFilter === "推荐"
      ? WORKS
      : WORKS.filter((item) => item.tags.includes(workFilter))

  const messages = React.useMemo(() => {
    if (!threadPrompt) return []
    return [
      ...buildThread(threadPrompt, threadFile, toolStage, replaySeed),
      ...extras,
    ]
  }, [extras, replaySeed, threadFile, threadPrompt, toolStage])

  React.useEffect(() => {
    if (!pendingFollow) return
    const text = pendingFollow
    const timer = window.setTimeout(() => {
      setExtras((prev) => [...prev, followUpReply(text)])
      setPendingFollow(null)
      setComposerStatus("idle")
    }, 800)
    return () => window.clearTimeout(timer)
  }, [pendingFollow])

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setScreen("home")
        setNavId("new")
        focusComposer()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function focusComposer() {
    window.setTimeout(() => {
      document
        .querySelector<HTMLTextAreaElement>("[data-slot=block-composer-panel] textarea")
        ?.focus()
    }, 0)
  }

  function clearSettleTimer() {
    if (settleTimer.current !== null) {
      window.clearTimeout(settleTimer.current)
      settleTimer.current = null
    }
  }

  function goHome(nextMode?: Mode) {
    if (nextMode) setMode(nextMode)
    setScreen("home")
    setNavId("new")
    focusComposer()
  }

  function beginThread(prompt: string, withFile = attachments.length > 0) {
    const text = prompt.trim()
    if (!text) return
    clearSettleTimer()
    setThreadPrompt(text)
    setThreadFile(withFile)
    setToolStage("approval")
    setReplaySeed((value) => value + 1)
    setExtras([])
    setPendingFollow(null)
    setComposerStatus("idle")
    setDraft("")
    setScreen("thread")
    setCorridorOpen(false)
    setRailOpen(false)
  }

  function handleToolDecision(decision: "allow-once" | "allow-session" | "deny") {
    clearSettleTimer()
    if (decision === "deny") {
      setToolStage("denied")
      setComposerStatus("idle")
      return
    }
    setToolStage("running")
    setComposerStatus("streaming")
    settleTimer.current = window.setTimeout(() => {
      setToolStage("settled")
      setComposerStatus("idle")
      settleTimer.current = null
    }, 900)
  }

  function openTask(id: WorkId) {
    setTaskId(id)
    setNoteOpen(false)
    setNoteDraft(notes[id] ?? "")
    setScreen("task")
    setMode("work")
    setRailOpen(false)
  }

  function applyLens(id: string, prompt: string) {
    setLens(id)
    setDraft(prompt)
    setScreen("home")
    setMode("chat")
    focusComposer()
  }

  function submitComposer(text: string) {
    const trimmed = text.trim()
    if (!trimmed && attachments.length === 0) return
    if (screen === "thread" && (toolStage === "settled" || toolStage === "denied")) {
      if (!trimmed || pendingFollow) return
      setExtras((prev) => [
        ...prev,
        {
          id: `user-${prev.length}-${trimmed.length}`,
          role: "user",
          parts: [{ type: "text", text: trimmed }],
        },
      ])
      setDraft("")
      setComposerStatus("streaming")
      setPendingFollow(trimmed)
      return
    }
    beginThread(trimmed || "核对已附上的实验记录，缺的气氛不要补。")
  }

  async function copyShare() {
    const line = "prism://界面化学组/证据板"
    try {
      await navigator.clipboard.writeText(line)
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 1600)
    } catch {
      setCopiedShare(false)
    }
  }

  function downloadTask(item: WorkItem) {
    const body = [`# ${item.title}`, "", ...item.brief, "", item.reply, "", item.delivery].join(
      "\n"
    )
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `${item.id}.md`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function openRail(appId?: string) {
    setRailOpen(true)
    if (appId) setDockedApp(appId)
  }

  const composer = (
    <ComposerPanel
      value={draft}
      onValueChange={setDraft}
      status={composerStatus}
      placeholder={
        screen === "thread"
          ? "顺着这次证据继续问，输入 @ 引用记录，输入 / 唤起研究技能…"
          : mode === "chat"
            ? "尽管问，或开一项研究任务…"
            : "尽管问，或做个研究任务…"
      }
      folders={RESEARCH_FOLDERS}
      contextPercent={36}
      contextTokensLabel="72K / 200K · 文献夹"
      attachments={attachments}
      onRemoveAttachment={(id) =>
        setAttachments((prev) => prev.filter((item) => item.id !== id))
      }
      onAddAttachment={(kind) => {
        const name =
          kind === "spreadsheet"
            ? "batches.csv"
            : kind === "code"
              ? "check-empty.ts"
              : kind === "image"
                ? "interface.png"
                : kind === "video"
                  ? "cycle-note.mp4"
                  : "humidity-log.pdf"
        setAttachments((prev) => [
          ...prev,
          { id: `file-${prev.length}-${kind}`, name, kind },
        ])
      }}
      mcpServers={mcpServers}
      onToggleMcpServer={(id, enabled) =>
        setMcpServers((prev) =>
          prev.map((server) => (server.id === id ? { ...server, enabled } : server))
        )
      }
      suggestions={RESEARCH_SUGGESTIONS}
      permission={permission}
      onPermissionChange={setPermission}
      modelId={modelId}
      onModelChange={setModelId}
      effort={effort}
      onEffortChange={setEffort}
      onSubmit={(payload) => submitComposer(payload.text)}
      onStop={() => {
        clearSettleTimer()
        setComposerStatus("idle")
        if (toolStage === "running") setToolStage("settled")
      }}
    />
  )

  return (
    <div className="dark fixed inset-0 flex overflow-hidden bg-background text-foreground">
      <ResearchSidebar
        mode={mode}
        navId={navId}
        desktopOpen={desktopOpen}
        mobileOpen={mobileOpen}
        projectsOpen={projectsOpen}
        projectId={projectId}
        copiedShare={copiedShare}
        onMode={(next) => {
          setMode(next)
          setScreen("home")
          setNavId("new")
          setWorkFilter("推荐")
        }}
        onNew={() => goHome()}
        onCollapse={() => {
          setSidebarWanted(false)
          setMobileNav(false)
        }}
        onToggleProjects={() => setProjectsOpen((value) => !value)}
        onSelectProject={(id) => {
          setProjectId(id)
          setMode("work")
          setScreen("home")
        }}
        onNav={(id) => {
          setNavId(id)
          switch (id) {
            case "mine":
              setScreen("home")
              setCorridorOpen(true)
              break
            case "library":
              openRail("zotero")
              break
            case "lab":
              openTask("humidity")
              break
            case "ideas":
              setScreen("home")
              setCorridorOpen(true)
              break
            case "board":
              setMode("work")
              setScreen("home")
              setWorkFilter("看板")
              break
            case "plugins":
              openRail("arxiv")
              break
            case "tasks":
              if (threadPrompt) {
                setScreen("thread")
              } else {
                beginThread("检查实验记录里还不能下结论的判断。", false)
              }
              break
            case "profile":
              setScreen("profile")
              break
            case "apps":
              openRail("github")
              break
            default: {
              const lensItem = CHAT_LENSES.find((item) => item.id === id)
              if (lensItem) applyLens(lensItem.id, lensItem.prompt)
            }
          }
        }}
        onShare={() => void copyShare()}
        onOpenProfile={() => setScreen("profile")}
      />

      {mobileOpen ? (
        <button
          type="button"
          className="absolute inset-0 z-20 bg-background/50 md:hidden"
          aria-label="关闭左侧栏"
          onClick={() => setMobileNav(false)}
        />
      ) : null}

      <div className="relative flex min-w-0 flex-1 p-2">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[20px] bg-background ring-1 ring-border/60">
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="展开左侧栏"
              className={cn(
                mobileOpen && "max-md:hidden",
                desktopOpen ? "md:hidden" : "md:inline-flex"
              )}
              onClick={() => {
                setSidebarWanted(true)
                setMobileNav(true)
              }}
            >
              <PanelLeftOpenIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={railOpen ? "关闭右侧栏" : "打开右侧栏"}
              aria-pressed={railOpen}
              onClick={() => setRailOpen((value) => !value)}
            >
              <PanelRightIcon />
            </Button>
          </div>

          {screen === "home" ? (
            <HomeStage
              mode={mode}
              autoOn={permission === "auto"}
              lens={lens}
              corridorOpen={corridorOpen}
              workFilter={workFilter}
              works={visibleWorks}
              composer={composer}
              onLens={(id, prompt) => applyLens(id, prompt)}
              onFilter={setWorkFilter}
              onOpenTask={openTask}
              onToggleCorridor={() => setCorridorOpen((value) => !value)}
              onCase={(prompt) => beginThread(prompt, attachments.length > 0)}
            />
          ) : null}

          {screen === "thread" ? (
            <ThreadStage
              messages={messages}
              composer={composer}
              onBack={() => setScreen("home")}
              onReplay={() => {
                clearSettleTimer()
                setToolStage("approval")
                setComposerStatus("idle")
                setExtras([])
                setReplaySeed((value) => value + 1)
              }}
              onToolDecision={handleToolDecision}
            />
          ) : null}

          {screen === "profile" ? (
            <ProfileStage
              copiedShare={copiedShare}
              onBack={() => setScreen("home")}
              onShare={() => void copyShare()}
              onSelect={(id) => {
                if (id === "home") setScreen("home")
                if (id === "work") {
                  setMode("work")
                  setScreen("home")
                }
                if (id === "thread") {
                  if (threadPrompt) setScreen("thread")
                  else beginThread("把本组今年核对过的判断收成一张贡献说明。", false)
                }
              }}
            />
          ) : null}

          {screen === "task" ? (
            <TaskStage
              item={task}
              noteOpen={noteOpen}
              note={notes[task.id] ?? ""}
              noteDraft={noteDraft}
              onBack={() => {
                setMode("work")
                setScreen("home")
              }}
              onToggleNote={() => {
                setNoteDraft(notes[task.id] ?? "")
                setNoteOpen((value) => !value)
              }}
              onNoteDraft={setNoteDraft}
              onSaveNote={() => {
                setNotes((current) => ({ ...current, [task.id]: noteDraft.trim() }))
                setNoteOpen(false)
              }}
              onDownload={() => downloadTask(task)}
              onRemix={() => {
                setMode("work")
                setDraft(task.brief[0] ?? "")
                setScreen("home")
                focusComposer()
              }}
            />
          ) : null}
        </div>
      </div>

      <ResearchRail
        open={railOpen}
        dockedApp={dockedApp}
        onClose={() => setRailOpen(false)}
        onNew={() => {
          setRailOpen(false)
          goHome("work")
        }}
        onStart={(id) => {
          if (id === "library") setDockedApp("zotero")
          if (id === "files") setDockedApp("eln")
          if (id === "board") {
            setRailOpen(false)
            setMode("work")
            setScreen("home")
            setWorkFilter("看板")
          }
          if (id === "apps") setDockedApp("github")
        }}
        onApp={(app) => setDockedApp(app.id)}
      />
    </div>
  )
}

function ResearchSidebar({
  mode,
  navId,
  desktopOpen,
  mobileOpen,
  projectsOpen,
  projectId,
  copiedShare,
  onMode,
  onNew,
  onCollapse,
  onToggleProjects,
  onSelectProject,
  onNav,
  onShare,
  onOpenProfile,
}: {
  mode: Mode
  navId: string
  desktopOpen: boolean
  mobileOpen: boolean
  projectsOpen: boolean
  projectId: string | null
  copiedShare: boolean
  onMode: (mode: Mode) => void
  onNew: () => void
  onCollapse: () => void
  onToggleProjects: () => void
  onSelectProject: (id: string) => void
  onNav: (id: string) => void
  onShare: () => void
  onOpenProfile: () => void
}) {
  const shownProjects = projectsOpen
    ? PROJECTS
    : PROJECTS.slice(0, COLLAPSED_PROJECT_COUNT)

  return (
    <aside
      className={cn(
        "z-30 shrink-0 overflow-hidden bg-background transition-[width] duration-300",
        desktopOpen ? "md:w-[232px]" : "md:w-0",
        mobileOpen
          ? "max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:w-[232px] max-md:shadow-2xl"
          : "max-md:w-0"
      )}
      aria-hidden={!desktopOpen && !mobileOpen}
    >
      <div className="flex h-full w-[232px] flex-col px-3 py-3">
        <div
          role="tablist"
          aria-label="对话或做事"
          className="grid grid-cols-2 gap-1 rounded-full bg-muted/70 p-1"
        >
          <ModeTab
            active={mode === "work"}
            icon={LayoutDashboardIcon}
            label="Work"
            onClick={() => onMode("work")}
          />
          <ModeTab
            active={mode === "chat"}
            icon={MessageCircleIcon}
            label="Chat"
            onClick={() => onMode("chat")}
          />
        </div>

        <button
          type="button"
          onClick={onNew}
          className="mt-3 flex items-center justify-between rounded-xl px-2 py-2 text-sm hover:bg-accent"
        >
          <span className="flex items-center gap-2">
            <SquarePenIcon className="size-4 text-muted-foreground" />
            {mode === "chat" ? "新的课题" : "新的研究任务"}
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <nav className="mt-1 flex flex-col" aria-label="功能">
          {mode === "chat" ? (
            <>
              <NavButton id="mine" label="我的课题" icon={FolderOpenIcon} active={navId === "mine"} onNav={onNav} />
              <NavButton id="library" label="文献库" icon={LibraryIcon} active={navId === "library"} onNav={onNav} />
              <NavButton id="lab" label="实验记录" icon={FlaskConicalIcon} active={navId === "lab"} onNav={onNav} />
              <NavButton id="ideas" label="灵感" icon={LightbulbIcon} active={navId === "ideas"} onNav={onNav} />
            </>
          ) : (
            <>
              <NavButton id="board" label="看板" icon={LayoutDashboardIcon} active={navId === "board"} onNav={onNav} />
              <NavButton id="plugins" label="文献插件" icon={PuzzleIcon} active={navId === "plugins"} onNav={onNav} />
              <NavButton id="tasks" label="任务中心" icon={BookOpenIcon} active={navId === "tasks"} onNav={onNav} />
              <NavButton id="apps" label="应用" icon={FolderIcon} active={navId === "apps"} onNav={onNav} badge="Beta" />
            </>
          )}
        </nav>

        {mode === "work" ? (
          <div className="mt-4">
            <button
              type="button"
              className="flex w-full items-center justify-between px-2 py-1 text-xs text-muted-foreground"
              onClick={onToggleProjects}
              aria-expanded={projectsOpen}
            >
              <span>项目</span>
              <span>{projectsOpen ? "收起" : "展开"}</span>
            </button>
            <div className="mt-1 flex flex-col">
              {shownProjects.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProject(item.id)}
                  className={cn(
                    "truncate rounded-lg px-2 py-1.5 text-left text-sm",
                    projectId === item.id
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-col">
            <button
              type="button"
              onClick={onCollapse}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              收起
            </button>
            <NavButton id="review" label="深度综述" icon={BookOpenIcon} active={navId === "review"} onNav={onNav} />
            <NavButton id="paper" label="论文精读" icon={FileTextIcon} active={navId === "paper"} onNav={onNav} />
            <NavButton id="repro" label="复现实验" icon={FlaskConicalIcon} active={navId === "repro"} onNav={onNav} />
            <NavButton id="table" label="数据表" icon={TableIcon} active={navId === "table"} onNav={onNav} />
            <NavButton id="chart" label="图表" icon={ChartColumnIcon} active={navId === "chart"} onNav={onNav} />
            <NavButton id="write" label="写作" icon={PenLineIcon} active={navId === "write"} onNav={onNav} />
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <button
            type="button"
            onClick={onShare}
            className="rounded-2xl bg-card px-3 py-2.5 text-left ring-1 ring-border/70"
          >
            <span className="flex items-center gap-2 text-sm">
              {copiedShare ? <CheckIcon className="size-4" /> : <Share2Icon className="size-4" />}
              {copiedShare ? "已复制证据板链接" : "分享给同组"}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              把这一夹课题的证据表交给同组的人
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 rounded-xl px-1 py-1 text-left hover:bg-accent"
          >
            <Avatar size="sm">
              <AvatarFallback>陈</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate text-sm">陈予安</div>
              <div className="truncate text-xs text-muted-foreground">贡献档案</div>
            </div>
          </button>
        </div>
      </div>
    </aside>
  )
}

function ModeTab({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean
  icon: LucideIcon
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-full py-1.5 text-sm",
        active ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  )
}

function NavButton({
  id,
  label,
  icon: Icon,
  active,
  badge,
  onNav,
}: {
  id: string
  label: string
  icon: LucideIcon
  active: boolean
  badge?: string
  onNav: (id: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onNav(id)}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm",
        active
          ? "bg-accent text-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
      {badge ? (
        <Badge variant="secondary" className="ml-auto px-1.5 py-0 text-[10px]">
          {badge}
        </Badge>
      ) : null}
    </button>
  )
}

function HomeStage(props: {
  mode: Mode
  autoOn: boolean
  lens: string | null
  corridorOpen: boolean
  workFilter: WorkFilter
  works: WorkItem[]
  composer: React.ReactNode
  onLens: (id: string, prompt: string) => void
  onFilter: (filter: WorkFilter) => void
  onOpenTask: (id: WorkId) => void
  onToggleCorridor: () => void
  onCase: (prompt: string) => void
}) {
  const chips = props.mode === "chat" ? CHAT_LENSES : null

  return (
    <div className="h-full min-h-0 overflow-y-auto">
      <div className="flex min-h-full flex-col">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="flex items-center gap-3">
          <h1 className="text-5xl font-semibold tracking-[0.18em] sm:text-7xl">
            PRISM
          </h1>
          {props.mode === "work" ? (
            <Badge variant="outline" className="mt-2 tracking-widest">
              LAB
            </Badge>
          ) : null}
        </div>
        {props.mode === "work" && props.autoOn ? (
          <p className="mt-3 text-xs tracking-wide text-muted-foreground">
            全自动会走完 {STAGES.join(" → ")}
          </p>
        ) : null}

        <div className="mt-8 w-full max-w-[680px]">
          {props.composer}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {chips
              ? chips.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant={props.lens === item.id ? "secondary" : "outline"}
                    size="sm"
                    className="rounded-full"
                    onClick={() => props.onLens(item.id, item.prompt)}
                  >
                    {item.label}
                  </Button>
                ))
              : WORK_FILTERS.map((item) => (
                  <Button
                    key={item}
                    type="button"
                    variant={props.workFilter === item ? "secondary" : "outline"}
                    size="sm"
                    className="rounded-full"
                    onClick={() => props.onFilter(item)}
                  >
                    {item}
                  </Button>
                ))}
          </div>

        </div>
      </div>
      {props.mode === "work" ? (
        <div id="works" className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-4 px-4 pt-2 pb-6 sm:grid-cols-3">
          {props.works.length === 0 ? (
            <div className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground sm:col-span-3">
              这个分类下还没有成品。从输入框开一项任务，或切回「推荐」。
            </div>
          ) : (
            props.works.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => props.onOpenTask(item.id)}
                className="text-left"
              >
                <SpotlightCard className="h-full p-0">
                  <WorkArt id={item.id} />
                </SpotlightCard>
                <span className="mt-2 block text-center text-sm text-muted-foreground">
                  {item.title}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}

      <div className="pb-6">
        {props.corridorOpen ? (
          <div className="px-4 pb-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">课题走廊</span>
              <Button type="button" variant="ghost" size="xs" onClick={props.onToggleCorridor}>
                收起
              </Button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {CORRIDOR.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => props.onCase(item.prompt)}
                  className="w-56 shrink-0 rounded-2xl bg-card px-4 py-3 text-left ring-1 ring-border/70"
                >
                  <span className="block text-sm">{item.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{item.detail}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex justify-center pb-5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground"
              onClick={props.onToggleCorridor}
            >
              <CompassIcon />
              探索课题
            </Button>
          </div>
        )}
      </div>
      </div>
    </div>
  )
}

function ThreadStage({
  messages,
  composer,
  onBack,
  onReplay,
  onToolDecision,
}: {
  messages: ReturnType<typeof buildThread>
  composer: React.ReactNode
  onBack: () => void
  onReplay: () => void
  onToolDecision: (decision: "allow-once" | "allow-session" | "deny") => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center gap-2 px-3 py-3 pr-14">
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          返回
        </Button>
        <span className="text-sm">研究对话</span>
        <Badge variant="outline" className="hidden sm:inline-flex">
          允许执行可以核对记录
        </Badge>
        <Button type="button" variant="ghost" size="xs" className="sm:ml-auto" onClick={onReplay}>
          重看
        </Button>
      </header>
      <AgentChatThread
        messages={messages}
        className="min-h-0 flex-1"
        onToolDecision={(_messageId, _toolId, decision) => onToolDecision(decision)}
        onRegenerate={onReplay}
      />
      <div className="px-4 pb-4">
        <div className="mx-auto w-full max-w-3xl">{composer}</div>
      </div>
    </div>
  )
}

function ProfileStage({
  copiedShare,
  onBack,
  onShare,
  onSelect,
}: {
  copiedShare: boolean
  onBack: () => void
  onShare: () => void
  onSelect: (id: string) => void
}) {
  return (
    <div className="flex h-full min-h-0 bg-background">
      <div className="hidden w-[260px] shrink-0 py-3 ps-3 lg:block">
        <DashboardSidebar
          selected="profile"
          brand={{ name: "Prism", subtitle: "界面化学组" }}
          groups={PROFILE_NAV}
          onSelect={onSelect}
          className="h-full"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <Button type="button" variant="ghost" size="sm" onClick={onBack}>
              返回工作台
            </Button>
            <span className="text-xs text-muted-foreground">贡献档案</span>
          </div>
          <AiProfileCard
            name="陈予安"
            handle="@chenyuan"
            initials="陈"
            badge="LAB"
            stats={[
              { value: "128", label: "核对过的判断" },
              { value: "36", label: "仍在质疑" },
              { value: "4.2h", label: "最长一次综述" },
              { value: "19 天", label: "连续记录" },
            ]}
            contributionsTotal={186}
            change="+12 条证据"
            onShare={onShare}
            onEdit={onBack}
          />
          {copiedShare ? (
            <p className="text-center text-xs text-muted-foreground">已复制证据板链接</p>
          ) : null}
          <AgentsChartCard total={24} startLabel="11 月" endLabel="今天" />
          <TokensChartCard
            title="读过的文献"
            total={48}
            change="+6 篇"
            startLabel="11 月"
            endLabel="今天"
          />
        </div>
      </div>
    </div>
  )
}

function TaskStage({
  item,
  noteOpen,
  note,
  noteDraft,
  onBack,
  onToggleNote,
  onNoteDraft,
  onSaveNote,
  onDownload,
  onRemix,
}: {
  item: WorkItem
  noteOpen: boolean
  note: string
  noteDraft: string
  onBack: () => void
  onToggleNote: () => void
  onNoteDraft: (value: string) => void
  onSaveNote: () => void
  onDownload: () => void
  onRemix: () => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 px-4 py-3 pr-16">
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          返回
        </Button>
        <h2 className="truncate text-sm font-medium">{item.title}</h2>
        <Badge variant="secondary">示例回放</Badge>
      </header>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-h-0 overflow-y-auto px-5 py-2 pb-6">
          <div className="max-w-xl space-y-4 text-sm leading-7">
            {item.brief.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-6 max-w-xl rounded-2xl bg-card p-4 ring-1 ring-border/70">
            <p className="text-sm leading-7">{item.reply}</p>
            <p className="mt-3 text-xs text-muted-foreground">{item.delivery}</p>
          </div>
          <div className="mt-6 max-w-xl">
            <Trace>
              {STAGES.map((stage, index) => (
                <TraceCollapsible key={stage} defaultOpen={index === 0}>
                  <TraceCollapsibleTrigger>
                    <TraceLine>
                      <TraceIcon>
                        <CheckIcon />
                      </TraceIcon>
                      <TraceTitle>{stage}</TraceTitle>
                    </TraceLine>
                  </TraceCollapsibleTrigger>
                  <TraceCollapsibleContent>
                    {stage === "构想"
                      ? "判断必须能被记录反驳。"
                      : stage === "证据"
                        ? "只保留能点回文献夹或实验记录的内容。"
                        : stage === "实验"
                          ? "对照写明气氛、时间和没测的量。"
                          : "样本量和未记录的预处理仍然站不住。"}
                  </TraceCollapsibleContent>
                </TraceCollapsible>
              ))}
            </Trace>
          </div>
          <div className="mt-8 flex items-center gap-2">
            <Button type="button" variant="outline" className="rounded-full" onClick={onRemix}>
              做同款
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="下载这份交付"
              onClick={onDownload}
            >
              <DownloadIcon />
            </Button>
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto border-t border-border lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between gap-2 px-4 py-2">
            <span className="truncate text-xs text-muted-foreground">{item.delivery}</span>
            <div className="flex items-center gap-1">
              <Button type="button" variant={noteOpen ? "secondary" : "ghost"} size="xs" onClick={onToggleNote}>
                批注
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" aria-label="下载" onClick={onDownload}>
                <DownloadIcon />
              </Button>
            </div>
          </div>
          {noteOpen ? (
            <form
              className="mx-4 mb-3 flex flex-col gap-2 rounded-xl bg-card p-3 ring-1 ring-border/70"
              onSubmit={(event) => {
                event.preventDefault()
                onSaveNote()
              }}
            >
              <label className="text-xs text-muted-foreground" htmlFor="task-note">
                写在这份成品上的批注
              </label>
              <textarea
                id="task-note"
                value={noteDraft}
                onChange={(event) => onNoteDraft(event.target.value)}
                rows={3}
                className="w-full resize-none rounded-lg bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="submit" size="sm" className="self-end">
                留下批注
              </Button>
            </form>
          ) : null}
          {note ? (
            <p className="mx-4 mb-3 rounded-xl bg-warning/10 px-3 py-2 text-sm text-warning-foreground">
              批注：{note}
            </p>
          ) : null}
          <div className="px-4 pb-6">
            <Artifact item={item} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Artifact({ item }: { item: WorkItem }) {
  if (item.id === "citations") {
    return (
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/70">
        <CitationMap />
        <ul className="space-y-2 px-4 py-4 text-sm">
          <li>原句路径：实验记录里的电阻读数。</li>
          <li>转述路径：综述把气氛条件省掉了。</li>
          <li>引言路径：只作为背景，不能当证据。</li>
        </ul>
      </div>
    )
  }
  if (item.id === "manuscript") {
    return (
      <article className="rounded-2xl bg-foreground px-6 py-6 text-background">
        <p className="text-xs tracking-[0.2em] opacity-70">第三节</p>
        <h3 className="mt-2 font-serif text-2xl leading-snug">证据，以及还不能选边的地方</h3>
        <p className="mt-4 font-serif text-sm leading-7">
          相对湿度升高时，记录到的界面电阻下降。这句只覆盖写明了气氛的批次。综述里更确定的机制解释，没有对应的原始记录。
        </p>
        <p className="mt-3 font-serif text-sm leading-7">
          没有出处的句子留在页边，不补文献，也不改写成结论。
        </p>
      </article>
    )
  }
  return (
    <div className="space-y-3">
      <HumidityArt />
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockTitle>conditions.txt</CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton value={"RH 20% → 80%，每档 30 min\n干燥氮气对照：2 个批次\n未记录预处理：空着"} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent>
          <CodeBlockLine>RH 20% → 80%，每档 30 min</CodeBlockLine>
          <CodeBlockLine>干燥氮气对照：2 个批次</CodeBlockLine>
          <CodeBlockLine>未记录预处理：空着</CodeBlockLine>
        </CodeBlockContent>
      </CodeBlock>
    </div>
  )
}

function WorkArt({ id }: { id: WorkId }) {
  if (id === "citations") return <CitationMap />
  if (id === "manuscript") {
    return (
      <div className="flex aspect-[16/10] flex-col bg-foreground p-4 text-background">
        <span className="text-[10px] tracking-[0.18em] opacity-60">MANUSCRIPT</span>
        <span className="mt-2 text-sm">证据与质疑</span>
        <span className="mt-3 h-1.5 w-full rounded-full bg-background/25" />
        <span className="mt-2 h-1.5 w-4/5 rounded-full bg-background/20" />
        <span className="mt-2 h-1.5 w-3/5 rounded-full bg-background/15" />
      </div>
    )
  }
  return <HumidityArt />
}

function HumidityArt() {
  const bars = [42, 55, 63, 78, 70, 84]
  return (
    <div className="relative aspect-[16/10] overflow-hidden bg-background">
      <div className="absolute inset-0 bg-gradient-to-br from-chart-5/50 via-background to-chart-2/40" />
      <div className="absolute inset-x-4 bottom-4 flex h-2/3 items-end gap-2">
        {bars.map((height) => (
          <span
            key={height}
            className="flex-1 rounded-t-md bg-foreground/80"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  )
}

function CitationMap() {
  return (
    <div className="relative aspect-[16/10] bg-background">
      <svg viewBox="0 0 160 100" className="h-full w-full text-chart-2" aria-hidden>
        <g fill="none" stroke="currentColor" strokeOpacity="0.55">
          <line x1="80" y1="50" x2="28" y2="28" />
          <line x1="80" y1="50" x2="132" y2="30" />
          <line x1="80" y1="50" x2="118" y2="78" />
          <line x1="28" y1="28" x2="48" y2="72" />
        </g>
        <g fill="currentColor">
          <circle cx="80" cy="50" r="6" />
          <circle cx="28" cy="28" r="3.5" />
          <circle cx="132" cy="30" r="3.5" />
          <circle cx="118" cy="78" r="3.5" />
          <circle cx="48" cy="72" r="3" />
        </g>
      </svg>
    </div>
  )
}

function ResearchRail({
  open,
  dockedApp,
  onClose,
  onNew,
  onStart,
  onApp,
}: {
  open: boolean
  dockedApp: string | null
  onClose: () => void
  onNew: () => void
  onStart: (id: (typeof RAIL_START)[number]["id"]) => void
  onApp: (app: RailApp) => void
}) {
  return (
    <aside
      className={cn(
        "z-30 shrink-0 overflow-hidden border-border bg-background transition-[width] duration-300",
        open
          ? "w-[300px] border-l max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:shadow-2xl"
          : "w-0 border-l-0"
      )}
      aria-hidden={!open}
    >
      <div className="flex h-full w-[300px] flex-col px-5 py-4">
        <div className="flex items-center justify-between">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="新的研究任务" onClick={onNew}>
            <PlusIcon />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="关闭右侧栏" onClick={onClose}>
            <XIcon />
          </Button>
        </div>
        <div className="mt-10">
          <h2 className="text-xs text-muted-foreground">从这里开始</h2>
          <div className="mt-4 flex flex-col gap-1">
            {RAIL_START.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                className="justify-start rounded-xl"
                onClick={() => onStart(item.id)}
              >
                {item.label}
                {item.id === "apps" ? (
                  <Badge variant="secondary" className="ml-2">
                    Beta
                  </Badge>
                ) : null}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-12">
          <h2 className="text-xs text-muted-foreground">推荐</h2>
          <div className="mt-4 flex flex-col gap-1">
            {RAIL_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onApp(app)}
                className={cn(
                  "rounded-xl px-3 py-2 text-left",
                  dockedApp === app.id ? "bg-accent" : "hover:bg-accent"
                )}
              >
                <span className="block text-sm">{app.name}</span>
                <span className="block text-xs text-muted-foreground">{app.detail}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
