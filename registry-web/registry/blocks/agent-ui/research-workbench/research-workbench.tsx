"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import { cn } from "@/registry/lib/utils"
import { PortalContainerProvider } from "@/registry/ui/portal-container"

import {
  DEMO_AGENTS,
  DEMO_CHECKS,
  DEMO_DETAIL_TABS,
  DEMO_DOSSIER_HEADLINE,
  DEMO_DOSSIER_INTERESTS,
  DEMO_EDGES,
  DEMO_GRAPH_NODES,
  DEMO_INSPIRATIONS,
  DEMO_MATERIALS,
  DEMO_MODULES,
  DEMO_PAPERS,
  DEMO_QUICK_ACTIONS,
  DEMO_RETRIEVAL,
  DEMO_SKILL_ITEMS,
  DEMO_TOPICS,
  DEMO_USER_NAME,
  DEMO_USER_ROLE,
  DEMO_WORKSPACE_DEGRADED,
  DEMO_WORKSPACE_ENTRIES,
} from "./research-data"
import { ResearchAgentRow } from "./research-agent-row"
import { ResearchCanvasView } from "./research-canvas-view"
import { ResearchCapabilities } from "./research-capabilities"
import { ResearchDetail } from "./research-detail"
import { ResearchDock } from "./research-dock"
import { ResearchDossier } from "./research-dossier"
import { ResearchHome } from "./research-home"
import { ResearchLibrary } from "./research-library"
import { ResearchOnboarding } from "./research-onboarding"
import { ResearchSettings } from "./research-settings"
import { ResearchSidebar } from "./research-sidebar"
import { ResearchSkillHub } from "./research-skill-hub"
import { ResearchTopbar } from "./research-topbar"
import type {
  ResearchAgent,
  ResearchDetailGuide,
  ResearchDetailTab,
  ResearchNodeKind,
  ResearchScreen,
  ResearchSettingsTab,
  ResearchWorkbenchProps,
} from "./research-types"

/** 内置的「开始」入口。插件经 `detailGuides` 追加，按 `order` 混排。 */
const BUILTIN_GUIDES: ResearchDetailGuide[] = [
  {
    id: "builtin:files",
    kind: "files",
    label: "工作区文件",
    description: "浏览 objects/ 与 library/ 下的文件",
    iconName: "files",
    order: 10,
  },
]

/** 有迷你悬浮坞时给底部留出的安全高度（px）。 */
const DOCK_INSET = 92
/** 坞展开对话流时的额外高度比例（相对舞台），与坞里的 `32cqh` 一致。 */
const DOCK_OPEN_INSET = "calc(32cqh + 96px)"

function useHeld<T>(controlled: T | undefined, initial: T) {
  const [internal, setInternal] = React.useState(initial)
  const value = controlled !== undefined ? controlled : internal
  const set = React.useCallback(
    (next: T) => {
      if (controlled === undefined) setInternal(next)
    },
    [controlled]
  )
  return [value, set] as const
}

function useNarrow(node: HTMLElement | null) {
  const [narrow, setNarrow] = React.useState(false)
  React.useEffect(() => {
    if (node === null) return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      setNarrow(width < 768)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])
  return narrow
}

function detailKindFor(kind: ResearchNodeKind | "topic"): ResearchDetailTab["kind"] {
  switch (kind) {
    case "survey":
      return "survey"
    case "idea":
      return "idea"
    case "experiment":
    case "manuscript":
    case "patent":
    case "deck":
    case "topic":
      return "material"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

/** `(kind, address)` 相同视为同一内容；没有地址时退回 id。 */
function sameContent(a: ResearchDetailTab, b: ResearchDetailTab) {
  if (a.address !== undefined && b.address !== undefined) {
    return a.kind === b.kind && a.address === b.address
  }
  return a.id === b.id
}

let guideSeq = 0
function newGuideTab(): ResearchDetailTab {
  guideSeq += 1
  return { id: `guide-${guideSeq}`, kind: "guide", title: "开始" }
}

const MAIN_SCREENS: ResearchScreen[] = ["home", "stream", "canvas"]
const DETAIL_SCREENS: ResearchScreen[] = ["home", "stream", "canvas", "library"]

export function ResearchWorkbench({
  className,
  userName = DEMO_USER_NAME,
  userRole = DEMO_USER_ROLE,
  demo = true,
  collapsed = false,
  agents = DEMO_AGENTS,
  topics = DEMO_TOPICS,
  edges = DEMO_EDGES,
  graphNodes = DEMO_GRAPH_NODES,
  quickActions = DEMO_QUICK_ACTIONS,
  inspirations = DEMO_INSPIRATIONS,
  materials = DEMO_MATERIALS,
  papers = DEMO_PAPERS,
  retrieval = DEMO_RETRIEVAL,
  modules = DEMO_MODULES,
  skillItems = DEMO_SKILL_ITEMS,
  checks = DEMO_CHECKS,
  dossierHeadline = DEMO_DOSSIER_HEADLINE,
  dossierInterests = DEMO_DOSSIER_INTERESTS,
  workspaceEntries = DEMO_WORKSPACE_ENTRIES,
  workspaceDegraded = DEMO_WORKSPACE_DEGRADED,
  runningAgentIds = [],
  detailGuides = [],
  composer,
  miniComposer,
  onMiniSubmit,
  thread,
  threadActivityKey,
  screen: screenProp,
  activeAgentId: agentProp,
  activeTopicId: topicProp,
  detailOpen: detailOpenProp,
  detailMode: detailModeProp,
  detailWidth: detailWidthProp,
  detailTabs: detailTabsProp,
  activeDetailTabId: activeDetailTabProp,
  canvasScope: canvasScopeProp,
  skin: skinProp,
  colorMode: colorModeProp,
  density: densityProp,
  sidebarMode = "standalone",
  onScreenChange,
  onActiveAgentChange,
  onTopicChange,
  onOpenSession,
  onDetailOpenChange,
  onDetailModeChange,
  onDetailWidthChange,
  onDetailTabsChange,
  onActiveDetailTabChange,
  onCanvasScopeChange,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  onExit,
  onQuickPrompt,
  onToggleSidebar,
  onNewSession,
  onCreateTopic,
  onImitateMaterial,
  onPinMaterial,
  onImportPaper,
  onOpenAddress,
  renderDetailBody,
  resolveGuide,
  sidebarHost,
  stageHost,
}: ResearchWorkbenchProps) {
  const defaultAgentId = agents.find((agent) => agent.kind === "auto")?.id ?? agents[0]?.id ?? ""
  const [screen, setScreenState] = useHeld(screenProp, "home" as ResearchScreen)
  const [agentId, setAgentState] = useHeld(agentProp, defaultAgentId)
  const [topicId, setTopicState] = useHeld<string | undefined>(topicProp, topics[0]?.id)
  const [detailOpen, setDetailOpenState] = useHeld(detailOpenProp, false)
  const [detailMode, setDetailModeState] = useHeld(detailModeProp, "side" as const)
  const [detailWidth, setDetailWidthState] = useHeld(detailWidthProp, 400)
  const [detailTabs, setDetailTabsState] = useHeld<ResearchDetailTab[]>(detailTabsProp, [])
  const [activeDetailTabId, setActiveDetailTabState] = useHeld<string | undefined>(activeDetailTabProp, undefined)
  const [canvasScope, setCanvasScopeState] = useHeld(canvasScopeProp, "topic" as const)
  const [skin, setSkinState] = useHeld(skinProp, "studio" as const)
  const [colorMode, setColorModeState] = useHeld(colorModeProp, "light" as const)
  const [density, setDensityState] = useHeld(densityProp, "default" as const)
  const [selectedModuleId, setSelectedModuleId] = React.useState<string | undefined>(undefined)
  const [navOpen, setNavOpen] = React.useState(false)
  const [dockOpen, setDockOpen] = React.useState(false)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [settingsTab, setSettingsTab] = React.useState<ResearchSettingsTab>("profile")
  // 独立预览页没有宿主替它保管折叠状态，自己保管。
  const [localCollapsed, setLocalCollapsed] = React.useState(false)
  const [portalEl, setPortalEl] = React.useState<HTMLElement | null>(null)
  const [stageEl, setStageEl] = React.useState<HTMLElement | null>(null)
  const narrow = useNarrow(stageEl)
  const split = sidebarHost !== undefined && sidebarHost !== null && stageHost !== undefined && stageHost !== null

  const sidebarCollapsed = sidebarMode === "host" ? collapsed : collapsed || localCollapsed
  const toggleSidebar = () => {
    if (sidebarMode === "host") onToggleSidebar?.()
    else {
      setLocalCollapsed(!localCollapsed)
      onToggleSidebar?.()
    }
  }

  const agent = agents.find((item) => item.id === agentId) ?? agents[0]
  const activeTopic = topics.find((topic) => topic.id === topicId)
  const isMainScreen = MAIN_SCREENS.includes(screen)
  const detailAvailable = DETAIL_SCREENS.includes(screen)
  const detailVisible = detailOpen && detailAvailable
  const showFullDock = detailVisible && detailMode === "full"
  const showSideDock = screen === "canvas" && !showFullDock
  const showDock = showSideDock || showFullDock
  const guides = React.useMemo(
    () => [...BUILTIN_GUIDES, ...detailGuides].sort((a, b) => a.order - b.order),
    [detailGuides]
  )

  function setScreen(next: ResearchScreen) {
    if (next === "canvas" && detailMode === "full") setDetailMode("side")
    if (next === "canvas" && topicId === undefined && topics[0] !== undefined) {
      setTopicState(topics[0].id)
      onTopicChange?.(topics[0].id)
    }
    setScreenState(next)
    onScreenChange?.(next)
    setNavOpen(false)
  }

  function setAgent(next: ResearchAgent) {
    setAgentState(next.id)
    onActiveAgentChange?.(next)
  }

  function setTopic(next: string) {
    setTopicState(next)
    onTopicChange?.(next)
    setScreen("stream")
  }

  function setDetailOpen(next: boolean) {
    setDetailOpenState(next)
    onDetailOpenChange?.(next)
  }

  function setDetailMode(next: "side" | "full") {
    setDetailModeState(next)
    onDetailModeChange?.(next)
  }

  function setDetailWidth(next: number) {
    setDetailWidthState(next)
    onDetailWidthChange?.(next)
  }

  function setTabs(next: ResearchDetailTab[]) {
    setDetailTabsState(next)
    onDetailTabsChange?.(next)
  }

  function setActiveTab(next: string) {
    setActiveDetailTabState(next)
    onActiveDetailTabChange?.(next)
  }

  function handleSkinChange(next: typeof skin) {
    setSkinState(next)
    onSkinChange?.(next)
  }

  function handleColorModeChange(next: typeof colorMode) {
    setColorModeState(next)
    onColorModeChange?.(next)
  }

  function handleDensityChange(next: typeof density) {
    setDensityState(next)
    onDensityChange?.(next)
  }

  function openSettingsModal(tab: ResearchSettingsTab = "general") {
    setSettingsTab(tab)
    setSettingsOpen(true)
    setNavOpen(false)
  }

  /** 打开一个页签；同一内容已开则聚焦。`replaceId` 指定就地替换的页签。 */
  function openTab(tab: ResearchDetailTab, replaceId?: string) {
    const existing = detailTabs.find((item) => sameContent(item, tab))
    if (existing !== undefined) {
      const rest = replaceId !== undefined && replaceId !== existing.id
        ? detailTabs.filter((item) => item.id !== replaceId)
        : detailTabs
      if (rest !== detailTabs) setTabs(rest)
      setActiveTab(existing.id)
    } else if (replaceId !== undefined && detailTabs.some((item) => item.id === replaceId)) {
      setTabs(detailTabs.map((item) => (item.id === replaceId ? tab : item)))
      setActiveTab(tab.id)
    } else {
      setTabs([...detailTabs, tab])
      setActiveTab(tab.id)
    }
    setDetailOpen(true)
  }

  function openGuide() {
    const existing = detailTabs.find((item) => item.kind === "guide")
    if (existing !== undefined) {
      setActiveTab(existing.id)
      setDetailOpen(true)
      return
    }
    openTab(newGuideTab())
  }

  function pickGuide(guide: ResearchDetailGuide, replaceId: string | undefined) {
    const tab: ResearchDetailTab | undefined =
      guide.kind === "files"
        ? { id: "builtin:files", kind: "files", title: "工作区文件", address: "werden:files/" }
        : resolveGuide?.(guide)
    if (tab === undefined) return
    openTab(tab, replaceId)
  }

  /** 演示路由：`werden:<kind>/<id>` 落到演示页签。外部先拿到机会。 */
  function openAddress(address: string) {
    if (onOpenAddress?.(address) === true) return
    const tab = DEMO_DETAIL_TABS.find(
      (item) => item.address === address || address.endsWith(`/${item.id}`)
    )
    if (tab !== undefined) openTab(tab)
  }

  function openNode(nodeId: string) {
    const node = graphNodes.find((item) => item.id === nodeId)
    openTab({
      id: `node-${nodeId}`,
      kind: detailKindFor(node?.kind ?? "idea"),
      address: `werden:node/${nodeId}`,
      title: node?.title ?? "节点",
      sourceLabel: "演示",
      paragraphs: ["这是演示页。节点上的会话还没有接到 DSH。"],
    })
  }

  function openMaterial(materialId: string) {
    const material = materials.find((item) => item.id === materialId)
    openTab({
      id: `material-${materialId}`,
      kind: "material",
      address: `werden:material/${materialId}`,
      title: material?.title ?? "素材",
      sourceLabel:
        material?.paperTitle !== undefined
          ? `演示素材 · ${material.paperTitle}${material.page !== undefined ? ` · 第 ${material.page} 页` : ""}`
          : "演示素材",
      paragraphs: [material?.caption ?? "这是演示素材。"],
      ...(material?.page !== undefined
        ? {
            anchors: [
              {
                id: `${materialId}-page`,
                label: "回溯原论文",
                page: material.page,
                precision: "page" as const,
              },
            ],
          }
        : {}),
    })
  }

  function openPaper(paperId: string) {
    const paper = papers.find((item) => item.id === paperId)
    openTab({
      id: `paper-${paperId}`,
      kind: "paper",
      address: `werden:paper/${paperId}`,
      title: paper?.title ?? "论文",
      sourceLabel:
        paper !== undefined ? `${paper.authors} · ${paper.venue} · ${paper.year}` : "演示论文",
      paragraphs: ["这是论文详情的演示页。全文与解析结果要等文献插件接上。"],
      ...(paper !== undefined
        ? { citation: `${paper.authors}. ${paper.title}. ${paper.venue}, ${paper.year}.` }
        : {}),
    })
  }

  const handleDetailToggle = (next: boolean) => {
    if (next && detailTabs.length === 0) openGuide()
    else setDetailOpen(next)
  }

  const handleMiniSubmit = (text: string) => {
    if (onMiniSubmit) {
      onMiniSubmit(text)
    } else {
      onQuickPrompt?.(text)
    }
    setDockOpen(true)
  }

  const sidebar = (
    <ResearchSidebar
      collapsed={sidebarCollapsed && !narrow}
      topics={topics}
      {...(topicId !== undefined ? { activeTopicId: topicId } : {})}
      screen={screen}
      userName={userName}
      userRole={userRole}
      colorMode={colorMode}
      onScreenChange={setScreen}
      onTopicChange={setTopic}
      onOpenSession={(sessionId) => {
        onOpenSession?.(sessionId)
        setScreen("stream")
      }}
      onOpenSettings={openSettingsModal}
      onColorModeChange={handleColorModeChange}
      onExit={() => onExit?.()}
      onToggleSidebar={toggleSidebar}
      showHeaderToggle={split && !narrow}
      {...(onCreateTopic ? { onCreateTopic } : {})}
    />
  )

  // 画布底部给极简悬浮坞让位：收起态只让出迷你胶囊，展开态再让出毛玻璃对话流。
  const dockInset = showSideDock ? (dockOpen ? DOCK_OPEN_INSET : `${DOCK_INSET}px`) : undefined

  const stageBody = (() => {
    switch (screen) {
      case "home":
        return (
          <ResearchHome
            userName={userName}
            agentName={agent?.name ?? "小准"}
            composer={composer}
            quickActions={quickActions}
            topics={topics}
            inspirations={inspirations}
            onQuickPrompt={(prompt) => onQuickPrompt?.(prompt)}
            onTopicChange={setTopic}
          />
        )
      case "stream":
        return (
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-hidden">
              {thread ?? <p className="p-6 text-sm text-muted-foreground">还没有消息</p>}
            </div>
            {!showDock ? (
              <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3">{composer}</div>
            ) : null}
          </div>
        )
      case "canvas":
        return (
          <div
            className="h-full min-h-0"
            style={dockInset !== undefined ? { paddingBottom: dockInset } : undefined}
          >
            <ResearchCanvasView
              topics={topics}
              edges={edges}
              graphNodes={graphNodes}
              scope={canvasScope}
              {...(topicId !== undefined ? { activeTopicId: topicId } : {})}
              onScopeChange={(scope) => {
                setCanvasScopeState(scope)
                onCanvasScopeChange?.(scope)
              }}
              onOpenNode={openNode}
              onEnterTopic={(next) => {
                setTopicState(next)
                onTopicChange?.(next)
                setCanvasScopeState("topic")
                onCanvasScopeChange?.("topic")
              }}
              onStartConversation={() => setScreen("stream")}
              className="h-full"
            />
          </div>
        )
      case "library":
        return (
          <ResearchLibrary
            materials={materials}
            papers={papers}
            retrieval={retrieval}
            detailOpen={detailVisible}
            onOpenDetail={() => handleDetailToggle(true)}
            onOpenMaterial={openMaterial}
            onOpenPaper={openPaper}
            onImitate={(materialId) => {
              if (onImitateMaterial) {
                onImitateMaterial(materialId)
                return
              }
              const material = materials.find((item) => item.id === materialId)
              if (material) {
                onQuickPrompt?.(`参考「${material.title}」的设计思路，为当前课题绘制类似图表或方法方案。`)
              }
              setScreen(topicId !== undefined ? "stream" : "home")
            }}
            onPin={(materialId) => {
              if (onPinMaterial) {
                onPinMaterial(materialId)
                return
              }
              openMaterial(materialId)
            }}
            onImport={() => {
              if (onImportPaper) {
                onImportPaper()
                return
              }
              const searchGuide = guides.find((item) => item.kind === "paper-search")
              if (searchGuide) pickGuide(searchGuide, undefined)
              else openGuide()
            }}
            className="h-full"
          />
        )
      case "capabilities":
        return (
          <ResearchCapabilities
            modules={modules}
            agents={agents}
            activeAgentId={agent?.id ?? defaultAgentId}
            onActiveAgentChange={setAgent}
            {...(selectedModuleId !== undefined ? { selectedId: selectedModuleId } : {})}
            onSelect={setSelectedModuleId}
            className="h-full"
          />
        )
      case "skills":
        return (
          <ResearchSkillHub
            skills={skillItems}
            onOpenCapabilities={() => setScreen("capabilities")}
            className="h-full"
          />
        )
      case "settings":
        return (
          <ResearchSettings
            embedded
            initialTab="general"
            skin={skin}
            colorMode={colorMode}
            density={density}
            userName={userName}
            userRole={userRole}
            dossierHeadline={dossierHeadline}
            dossierInterests={dossierInterests}
            topics={topics}
            agents={agents}
            onOpenCapabilities={() => setScreen("capabilities")}
            onSkinChange={handleSkinChange}
            onColorModeChange={handleColorModeChange}
            onDensityChange={handleDensityChange}
          />
        )
      case "profile":
        return (
          <ResearchSettings
            embedded
            initialTab="profile"
            skin={skin}
            colorMode={colorMode}
            density={density}
            userName={userName}
            userRole={userRole}
            dossierHeadline={dossierHeadline}
            dossierInterests={dossierInterests}
            topics={topics}
            agents={agents}
            onOpenCapabilities={() => setScreen("capabilities")}
            onSkinChange={handleSkinChange}
            onColorModeChange={handleColorModeChange}
            onDensityChange={handleDensityChange}
          />
        )
      case "dossier":
        return (
          <ResearchDossier
            headline={dossierHeadline}
            interests={dossierInterests}
            topics={topics}
          />
        )
      case "onboarding":
        return (
          <ResearchOnboarding
            checks={checks}
            onClose={() => setScreen(topicId !== undefined ? "stream" : "home")}
          />
        )
      default: {
        const unreachable: never = screen
        return unreachable
      }
    }
  })()

  const frame = (extraClass: string) =>
    cn(
      "bg-sidebar text-foreground",
      colorMode === "dark" && "dark",
      extraClass
    )

  const topbar = (
    <ResearchTopbar
      demo={demo}
      sidebarCollapsed={sidebarCollapsed}
      detailOpen={detailVisible}
      showDetailToggle={false}
      {...(narrow && !split
        ? { onOpenNavigation: () => setNavOpen(true) }
        : !split
          ? { onToggleSidebar: toggleSidebar }
          : {})}
      onDetailOpenChange={handleDetailToggle}
      onExit={() => onExit?.()}
    />
  )

  const dockNode = (
    <ResearchDock
      thread={thread ?? <p className="text-sm text-muted-foreground">还没有消息</p>}
      {...(miniComposer !== undefined ? { miniComposer } : {})}
      agentName={agent?.name ?? "小准"}
      onSubmit={handleMiniSubmit}
      open={dockOpen}
      onOpenChange={setDockOpen}
      {...(threadActivityKey !== undefined ? { activityKey: threadActivityKey } : {})}
      onExpand={() => {
        if (detailMode === "full") setDetailMode("side")
        setScreen("stream")
      }}
    />
  )

  /**
   * Kimi 式左右独立分栏：
   * 左侧主舞台列自带 ResearchAgentRow（含居中 对话|画布 药丸与 Preset 条）和局域沉浸坞；
   * 右侧详情栏直接平级紧贴顶部外框条，不与主舞台共用多智能体头部。
   */
  const stageSurface = (
    <div
      data-slot="research-stage-surface"
      className={cn(
        "relative flex min-h-0 flex-1 flex-row overflow-hidden bg-background",
        !narrow && !sidebarCollapsed ? "rounded-tl-2xl" : ""
      )}
    >
      <div
        data-slot="research-main-column"
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      >
        {isMainScreen ? (
          <ResearchAgentRow
            agents={agents}
            activeAgentId={agent?.id ?? defaultAgentId}
            runningAgentIds={runningAgentIds}
            {...(activeTopic !== undefined ? { topicTitle: activeTopic.title } : {})}
            detailOpen={detailVisible}
            detailAvailable={detailAvailable}
            onActiveAgentChange={setAgent}
            onAddAgent={() => setScreen("capabilities")}
            onDetailOpenChange={handleDetailToggle}
            screen={screen}
            showViewPill
            onScreenChange={setScreen}
            {...(onNewSession ? { onNewSession } : {})}
          />
        ) : null}
        <div className="min-h-0 min-w-0 flex-1">{stageBody}</div>
        {showSideDock ? dockNode : null}
      </div>

      <ResearchDetail
        open={detailVisible}
        mode={detailMode}
        width={detailWidth}
        tabs={detailTabs}
        {...(activeDetailTabId !== undefined ? { activeTabId: activeDetailTabId } : {})}
        guides={guides}
        topics={topics}
        workspaceEntries={workspaceEntries}
        {...(workspaceDegraded !== undefined ? { workspaceDegraded } : {})}
        {...(renderDetailBody ? { renderBody: renderDetailBody } : {})}
        bottomInset={showFullDock ? DOCK_INSET : 0}
        onActiveTabChange={setActiveTab}
        onCloseTab={(tabId) => {
          const next = detailTabs.filter((tab) => tab.id !== tabId)
          setTabs(next)
          const fallback = next[next.length - 1]?.id
          if (fallback !== undefined) setActiveTab(fallback)
          if (next.length === 0) setDetailOpen(false)
        }}
        onClose={() => setDetailOpen(false)}
        onModeChange={setDetailMode}
        onWidthChange={setDetailWidth}
        onOpenGuide={openGuide}
        onPickGuide={pickGuide}
        onOpenAddress={openAddress}
        {...(onOpenSession ? { onContinueSession: onOpenSession } : {})}
        {...(onNewSession
          ? { onStartNodeSession: () => onNewSession(agent?.id ?? defaultAgentId) }
          : {})}
        {...(onImitateMaterial ? { onImitateMaterial } : {})}
        {...(onPinMaterial ? { onPinMaterial } : {})}
      />

      {showFullDock ? dockNode : null}
    </div>
  )

  const settingsModal = (
    <ResearchSettings
      open={settingsOpen}
      onOpenChange={setSettingsOpen}
      initialTab={settingsTab}
      skin={skin}
      colorMode={colorMode}
      density={density}
      userName={userName}
      userRole={userRole}
      dossierHeadline={dossierHeadline}
      dossierInterests={dossierInterests}
      topics={topics}
      agents={agents}
      onOpenCapabilities={() => setScreen("capabilities")}
      onSkinChange={handleSkinChange}
      onColorModeChange={handleColorModeChange}
      onDensityChange={handleDensityChange}
    />
  )

  // 真宿主双 Portal 模式：左栏与舞台顶部的 h-10 bg-sidebar 无缝拼接成 L 形外框。
  const splitStage = (
    <div
      ref={setStageEl}
      data-werden-ui=""
      data-theme={skin}
      data-density={density}
      data-slot="research-workbench"
      className={frame("relative flex h-full min-h-0 min-w-0 flex-1 flex-col")}
      style={{ containerType: "size", containerName: "stage", colorScheme: colorMode }}
    >
      {topbar}
      {stageSurface}
      {settingsModal}
      <div ref={setPortalEl} data-werden-portal className="pointer-events-none absolute inset-0 z-40" />
    </div>
  )

  const themedSidebar = (
    <div
      data-werden-ui=""
      data-theme={skin}
      data-density={density}
      style={{ colorScheme: colorMode }}
      className={frame("h-full")}
    >
      {sidebar}
    </div>
  )

  if (split && sidebarHost && stageHost) {
    return (
      <PortalContainerProvider container={portalEl}>
        {createPortal(themedSidebar, sidebarHost)}
        {createPortal(splitStage, stageHost)}
      </PortalContainerProvider>
    )
  }

  // 独立预览：顶部外框条贯通全宽，下方左栏、主舞台与右侧栏无缝嵌入（折叠后左栏宽度归零）。
  return (
    <div
      data-slot="research-workbench"
      data-werden-ui=""
      data-theme={skin}
      data-density={density}
      style={{ colorScheme: colorMode }}
      className={frame(cn("relative flex h-[820px] w-full flex-col overflow-hidden rounded-2xl border", className))}
    >
      <PortalContainerProvider container={portalEl}>
        {topbar}
        <div className="relative flex min-h-0 flex-1">
          {narrow || sidebarCollapsed ? null : <div className="w-56 shrink-0">{sidebar}</div>}
          <div
            ref={setStageEl}
            data-slot="research-stage"
            className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col"
            style={{ containerType: "size", containerName: "stage" }}
          >
            {stageSurface}
          </div>
          {navOpen && narrow ? (
            <div className="absolute inset-0 z-30 flex bg-background/80 backdrop-blur-xs">
              <div className="h-full w-64 max-w-[80%] border-r bg-sidebar">{sidebar}</div>
              <button type="button" className="min-w-0 flex-1" aria-label="关闭导航" onClick={() => setNavOpen(false)} />
            </div>
          ) : null}
        </div>
        {settingsModal}
        <div ref={setPortalEl} data-werden-portal className="pointer-events-none absolute inset-0 z-40" />
      </PortalContainerProvider>
    </div>
  )
}
