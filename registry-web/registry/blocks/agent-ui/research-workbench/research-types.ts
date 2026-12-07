import type { ReactNode } from "react"

/** 科研工作台的数据模型。字段说明见 Werden-Science 的 research-workbench-contract。 */

export type ResearchScreen =
  | "home"
  | "stream"
  | "canvas"
  | "library"
  | "capabilities"
  | "skills"
  | "settings"
  | "profile"
  | "dossier"
  | "onboarding"

export type ResearchSettingsTab =
  | "profile"
  | "general"
  | "appearance"
  | "storage"
  | "agents"

export type ResearchSkin = "studio" | "caffeine" | "mono"
export type ResearchColorMode = "light" | "dark"
export type ResearchDensity = "compact" | "default" | "comfortable"
export type ResearchAgentKind = "auto" | "specialist" | "custom"
export const RESEARCH_OBJECT_KINDS = [
  "survey", "idea", "experiment", "dataset", "figure", "manuscript", "patent", "deck",
] as const
export type ResearchNodeKind = (typeof RESEARCH_OBJECT_KINDS)[number]

export interface ResearchObjectReference {
  objectId: string
  kind: ResearchNodeKind
  address: string
  title: string
}

export interface ResearchObjectPreview {
  markdown?: string
  summary?: string
}

export interface ResearchGhostSource {
  topicId: string
  topicTitle: string
}

export interface ResearchPosition {
  x: number
  y: number
}

export interface ResearchCreateObjectInput {
  kind: ResearchNodeKind
  title: string
  position: ResearchPosition
}

interface ResearchCanvasActions {
  onCreateTopic?: () => void
  onShareObject?: (topicId: string, objectId: string) => void | Promise<void>
  onAskWithReference?: (topicId: string, reference: ResearchObjectReference) => void
  onReadObjectPreview?: (reference: ResearchObjectReference) => Promise<ResearchObjectPreview>
  onExportTopic?: (topicId: string) => void | Promise<void>
  onMoveObject?: (topicId: string, objectId: string, position: ResearchPosition, expectedRevision: number) => void | Promise<void>
  onCreateObject?: (topicId: string, input: ResearchCreateObjectInput) => void | Promise<void>
}
export type ResearchNodeState = "idle" | "running" | "attention" | "done" | "failed"
export type ResearchEdgeKind =
  | "derives"
  | "evidences"
  | "tests"
  | "questions"
  | "inspires"
  | "cites"
export type CapabilitySlot = "core" | "cabin" | "wing" | "hardpoint"
export type CapabilityKind = "persona" | "skill" | "mcp" | "prompt"
export type Readiness = "ready" | "missing" | "failed"

export type ResearchAgentTone = 1 | 2 | 3 | 4 | 5

export interface ResearchAgent {
  id: string
  name: string
  role: string
  kind: ResearchAgentKind
  description: string
  /** 星芒标识色阶（映射 `chart-1..5`），缺省按序号循环分配。 */
  tone?: ResearchAgentTone
}

export interface ResearchSession {
  id: string
  title: string
  updatedLabel: string
}

export interface ResearchNode {
  id: string
  topicId: string
  title: string
  kind: ResearchNodeKind
  state: ResearchNodeState
}

export interface ResearchTopic {
  id: string
  title: string
  summary: string
  nodes: ResearchNode[]
  sessions?: ResearchSession[]
}

export interface ResearchEdge {
  id: string
  source: string
  target: string
  kind: ResearchEdgeKind
  label?: string
  objectIds?: string[]
  /** The displaying topic when an edge belongs to a specific topic projection. */
  topicId?: string
  crossTopic?: boolean
}

export interface ResearchQuickAction {
  id: string
  label: string
  prompt: string
}

export interface ResearchInspiration {
  id: string
  title: string
  summary: string
  topicId: string
}

/** 内置页签种类。插件注册的种类是任意字符串，交给 `renderDetailBody`。 */
export type ResearchBuiltinTabKind =
  | "guide"
  | "files"
  | "survey"
  | "paper"
  | "material"
  | "idea"
export type ResearchDetailTabKind = ResearchBuiltinTabKind | (string & {})

/** 出处锚点四态核验结果（对齐 SourceAnchor 状态机）。 */
export type ResearchAnchorVerificationState =
  | "located"
  | "verified"
  | "stale"
  | "abstract_only"
  | "unverified"

/** 出处锚点：页码、可回溯精度与四态核验状态。 */
export interface ResearchSourceAnchor {
  id: string
  label: string
  paperTitle?: string
  page?: number
  precision: "block" | "page" | "text-only"
  state?: ResearchAnchorVerificationState
  parseEngine?: "mineru" | "pdfjs" | "abstract"
  quote?: string
}

/** 右栏「结论 ↔ 原文摘录对照表」单行记录。 */
export interface ResearchEvidenceComparisonRow {
  id: string
  claim: string
  anchorId: string
  paperTitle: string
  page?: number
  precision: "block" | "page" | "text-only"
  state: ResearchAnchorVerificationState
  quote: string
}

export interface ResearchDetailTab {
  id: string
  kind: ResearchDetailTabKind
  title: string
  /** 资源地址，如 `werden:survey/<id>`。同一 `(kind, address)` 只开一个页签。 */
  address?: string
  sourceLabel?: string
  version?: number
  /** 外部投影用独立只读页签，避免调用可编辑的宿主详情渲染器。 */
  ghost?: ResearchGhostSource
  previewTopicId?: string
  /** Original report source; takes precedence over legacy plain paragraphs. */
  markdown?: string
  paragraphs?: string[]
  /** 大纲标签，按顺序显示在正文上方。 */
  outline?: string[]
  anchors?: ResearchSourceAnchor[]
  /** 结构化「结论 ↔ 原文摘录」核验对照行。 */
  comparisons?: ResearchEvidenceComparisonRow[]
  /** 复制引用时写入剪贴板的文本。 */
  citation?: string
}

/** 「开始」引导页上的一枚入口胶囊。 */
export interface ResearchDetailGuide {
  id: string
  kind: ResearchDetailTabKind
  label: string
  description?: string
  /** lucide 图标名的语义键，见 research-detail 的 GUIDE_ICONS。 */
  iconName?: string
  order: number
}

export interface ResearchArtifact {
  id: string
  kind: string
  title: string
  summary: string
  tabId: string
  address?: string
}

export type ResearchMaterialAspect = "tall" | "wide" | "square" | "medium"

export interface ResearchMaterial {
  id: string
  title: string
  kind: "figure" | "table" | "method"
  caption: string
  topicId: string
  /** 回溯原论文的页码。 */
  page?: number
  paperTitle?: string
  /** 瀑布流画幅比例，用于图片/图表的自然高低错落。 */
  aspect?: ResearchMaterialAspect
  /** 真实图片地址；缺省时展示令牌色矢量科研示意。 */
  imageSrc?: string
}

export type ResearchPaperStage = "ready" | "needs-fulltext" | "needs-parse"

export interface ResearchPaper {
  id: string
  title: string
  authors: string
  venue: string
  year: number
  stage: ResearchPaperStage
  topicIds: string[]
}

export interface ResearchWorkspaceEntry {
  path: string
  kind: "folder" | "file"
  topicId?: string
  /** 文件正文预览（演示）。 */
  preview?: string
}

export interface ResearchRetrieval {
  mode: "keyword" | "semantic" | "image"
  degraded: boolean
  reason?: string
}

export interface CapabilityModule {
  id: string
  slot: CapabilitySlot
  kind: CapabilityKind
  title: string
  summary: string
  /** 连接或装配状态，决定蓝图上的状态灯。缺省视为 ready。 */
  status?: Readiness
  /** 所属 Preset；缺省表示所有 Preset 共用。 */
  agentId?: string
}

/** 科研能力库条目（Skill / MCP / 科研工作流连接器）。 */
export interface ResearchSkillEntry {
  id: string
  name: string
  category: "文献检索" | "证据审计" | "实验与代码" | "写作与排版"
  kind: "skill" | "mcp" | "connector"
  summary: string
  enabled: boolean
  status: Readiness
  tone: ResearchAgentTone
}

export interface ReadinessCheck {
  id: string
  label: string
  status: Readiness
  detail: string
}

export interface ResearchGraphNode {
  id: string
  topicId: string
  title: string
  kind: ResearchNodeKind | "topic"
  state: ResearchNodeState
  /** Legacy count, only displayed on topic containers. */
  sessionCount?: number
  ghost?: ResearchGhostSource
  sharedTopics?: { id: string; title: string }[]
  placementRevision?: number
  preview?: ResearchObjectPreview
  x: number
  y: number
}

/**
 * 左栏所在的宿主：`host` 是 DSH 的 sidebar 列（折叠时宿主保留窄轨），
 * `standalone` 是独立预览页（折叠时宽度归零）。
 */
export type ResearchSidebarMode = "host" | "standalone"

export interface ResearchSidebarProps {
  collapsed: boolean
  topics: ResearchTopic[]
  activeTopicId?: string
  screen: ResearchScreen
  userName: string
  userRole?: string
  colorMode?: ResearchColorMode
  onScreenChange: (screen: ResearchScreen) => void
  onTopicChange: (topicId: string) => void
  onOpenSession: (sessionId: string) => void
  onExit: () => void
  onOpenSettings?: (tab?: ResearchSettingsTab) => void
  onColorModeChange?: (mode: ResearchColorMode) => void
  /** 新建课题。缺省时不显示入口。 */
  onCreateTopic?: () => void
  /** 折叠或收起左栏按钮。宿主分栏模式下展开态顶部也用它。 */
  onToggleSidebar?: () => void
  /** 是否在展开态顶部渲染品牌行（真宿主双 Portal 与独立预览开启）。 */
  showHeaderToggle?: boolean
  /** Windows 标题栏已接管左上角折叠键时，隐藏品牌行右侧的重复折叠按钮。 */
  hideCollapseButton?: boolean
  className?: string
}

/**
 * Kimi 式一体化 L 形外框顶部条：与左栏同底色（`--sidebar`）、无分隔线，和左栏无缝拼成 L 形外框。
 * 左段承载折叠/窄屏导航键与当前课题/页面上下文，中段承载沉槽式分段视图切换药丸，右段承载轻量动作、演示标记与详情栏开关。
 */
export interface ResearchTopbarProps {
  demo: boolean
  sidebarCollapsed: boolean
  showSidebarToggle?: boolean
  detailOpen: boolean
  showDetailToggle: boolean
  screen?: ResearchScreen
  topicTitle?: string
  pageTitle?: string
  pageCount?: number
  lineage?: ResearchSessionLineage
  onReturnToParent?: (parentSessionId: string) => void
  viewOptions?: ResearchHeaderViewOption[]
  activeViewId?: string
  onViewChange?: (viewId: string) => void
  viewPillLabel?: string
  headerActions?: ReactNode
  onToggleSidebar?: () => void
  onDetailOpenChange: (open: boolean) => void
  onExit: () => void
  onOpenNavigation?: () => void
  className?: string
}

/** 分身子会话的父子回溯信息（用于顶栏面包屑一键返回小准总控）。 */
export interface ResearchSessionLineage {
  parentSessionId: string
  parentLabel: string
  currentLabel: string
  nodeTitle?: string
}

/** 真实持久化的工作台偏好（对应 `.werden/preferences.json`）。 */
export interface ResearchPreferences {
  auditBeforeReportWrite: boolean
  defaultPageCitations: boolean
  autoBindCanvasNode: boolean
}

/** 可编辑的研究者跨课题画像（对应 `.werden/dossier/profile.json`）。 */
export interface ResearcherProfileData {
  userName: string
  academicStage: "本科生" | "硕士研究生" | "博士研究生" | "青年学者"
  institution?: string
  headline: string
  interests: string[]
  revision?: number
}

/** 真实聚合的科研贡献与证据核验账本（`null` 表示宿主未统计，绝不伪造 0 或随机数）。 */
export interface ResearchDossierMetrics {
  isDemoSample?: boolean
  papersCount: number
  parsedPapersCount: number
  deliverablesCount: number
  anchors: {
    verified: number
    stale: number
    abstractOnly: number
    unverified: number
  }
  totalTokens: number | null
  totalSessions: number | null
  activityDays?: Array<{
    date: string
    runs: number
    verifiedCitations?: number
  }>
  agentUsage?: Array<{
    agentId: string
    name: string
    runs: number
    tokens: number | null
    tone?: ResearchAgentTone
  }>
}

/** 统一居中分段药丸的单个选项（供对话/画布、团队/办公室、素材/论文、目录/收编复用）。 */
export interface ResearchHeaderViewOption {
  id: string
  label: string
  disabled?: boolean
}

/** 主舞台统一头部（对齐 Accordee Agent 模板双行语法）：
 * Row 1 (h-11)：左侧图标 + 页面/课题名（或子会话回总控面包屑） | 正中统一模式药丸 | 右侧页面动作 + 演示标记 + 右栏展开；
 * Row 2 (h-11，主工作屏)：多智能体 Preset 页签条 + 分隔线 + 添加 + 新会话。
 */
export interface ResearchAgentRowProps {
  agents: ResearchAgent[]
  activeAgentId: string
  runningAgentIds: string[]
  topicTitle?: string
  pageTitle?: string
  pageCount?: number
  lineage?: ResearchSessionLineage
  onReturnToParent?: (parentSessionId: string) => void
  sidebarCollapsed?: boolean
  showSidebarToggle?: boolean
  onToggleSidebar?: () => void
  onOpenNavigation?: () => void
  onExit?: () => void
  demo?: boolean
  showPresets?: boolean
  /** 外框顶栏已接管标题与视图药丸时，舞台内仅渲染单行智能体 Preset 直选条。 */
  presetsOnly?: boolean
  detailOpen: boolean
  detailAvailable: boolean
  onActiveAgentChange: (agent: ResearchAgent) => void
  onAddAgent: () => void
  onOpenDossier?: () => void
  onDetailOpenChange: (open: boolean) => void
  screen: ResearchScreen
  showViewPill: boolean
  /** 若传入则覆盖默认的「对话 | 画布」药丸，用于在所有顶级屏保持居中同一位置。 */
  viewOptions?: ResearchHeaderViewOption[]
  activeViewId?: string
  onViewChange?: (viewId: string) => void
  viewPillLabel?: string
  /** 屏幕专属右侧轻量动作（如检索模式指示、前往智能体装配）。 */
  headerActions?: ReactNode
  onScreenChange: (screen: ResearchScreen) => void
  onNewSession?: (agentId: string) => void
  className?: string
}

export interface ResearchHomeProps {
  userName: string
  agentName: string
  composer: ReactNode
  quickActions: ResearchQuickAction[]
  topics: ResearchTopic[]
  inspirations: ResearchInspiration[]
  onQuickPrompt: (prompt: string) => void
  onTopicChange: (topicId: string) => void
  className?: string
}

export interface ResearchOnboardingProps {
  checks: ReadinessCheck[]
  onClose: () => void
}

export interface ResearchSettingsProps {
  skin: ResearchSkin
  colorMode: ResearchColorMode
  density: ResearchDensity
  onSkinChange: (skin: ResearchSkin) => void
  onColorModeChange: (mode: ResearchColorMode) => void
  onDensityChange: (density: ResearchDensity) => void
  preferences?: ResearchPreferences
  onPreferencesChange?: (patch: Partial<ResearchPreferences>) => void
  storageRoot?: string
  checks?: ReadinessCheck[]
  profile?: ResearcherProfileData
  onSaveProfile?: (profile: ResearcherProfileData) => void
  dossierMetrics?: ResearchDossierMetrics | null
  /** 模态窗开关；缺省或 `embedded` 时内联渲染。 */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  embedded?: boolean
  initialTab?: ResearchSettingsTab
  userName?: string
  userRole?: string
  dossierHeadline?: string
  dossierInterests?: string[]
  topics?: ResearchTopic[]
  agents?: ResearchAgent[]
  onOpenCapabilities?: () => void
  className?: string
}

export interface ResearchProfileProps {
  userName: string
  role: string
  topicCount: number
}

export interface ResearchDossierProps {
  headline: string
  interests: string[]
  topics: ResearchTopic[]
}

export interface ResearchCanvasViewProps extends ResearchCanvasActions {
  topics: ResearchTopic[]
  edges: ResearchEdge[]
  graphNodes: ResearchGraphNode[]
  scope: "global" | "topic"
  activeTopicId?: string
  onScopeChange: (scope: "global" | "topic") => void
  onOpenNode: (node: ResearchGraphNode) => void
  onEnterTopic?: (topicId: string, focusObjectId?: string) => void
  focusObject?: { topicId: string; objectId: string }
  onStartConversation: () => void
  className?: string
}

export interface ResearchMiniComposerProps {
  placeholder?: string
  threadOpen: boolean
  onToggleThread: () => void
  onExpand?: () => void
  onSubmit?: (text: string) => void
  className?: string
}

export interface ResearchDockProps {
  thread: ReactNode
  composer?: ReactNode
  /** 覆盖默认的极简迷你输入框。 */
  miniComposer?: ReactNode
  agentName?: string
  onSubmit?: (text: string) => void
  onExpand: () => void
  /** 对话流展开或收起。缺省由坞自己保管，默认收起。 */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** 变化时（例如新消息）自动展开对话流。 */
  activityKey?: string | number
  className?: string
}

export interface ResearchDetailProps {
  open: boolean
  mode: "side" | "full"
  width: number
  tabs: ResearchDetailTab[]
  activeTabId?: string
  guides: ResearchDetailGuide[]
  onActiveTabChange: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  onClose: () => void
  onModeChange: (mode: "side" | "full") => void
  onWidthChange: (width: number) => void
  /** 页签条末端的 `+`：打开或聚焦「开始」页签。 */
  onOpenGuide: () => void
  renderActiveHeader?: (tab: ResearchDetailTab) => ReactNode
  renderGhostPreview?: (tab: ResearchDetailTab) => ReactNode
  /** 在 `replaceTabId` 的位置打开某个种类。 */
  onPickGuide: (guide: ResearchDetailGuide, replaceTabId: string | undefined) => void
  /** 正文里的出处、文件等链接。 */
  onOpenAddress?: (address: string) => void
  /** 未内置的种类交给外部渲染；返回 undefined 表示不认识。 */
  renderBody?: (tab: ResearchDetailTab) => ReactNode | undefined
  workspaceEntries?: ResearchWorkspaceEntry[]
  workspaceDegraded?: string
  topics?: ResearchTopic[]
  /** 全宽时底部为沉浸坞让出的高度（px）。 */
  bottomInset?: number
  className?: string
}

export interface ResearchLibraryProps {
  materials: ResearchMaterial[]
  papers?: ResearchPaper[]
  retrieval: ResearchRetrieval
  /** 受控子视图；由工作台统一抬升至顶部居中胶囊时传入。 */
  view?: "materials" | "papers"
  onViewChange?: (view: "materials" | "papers") => void
  /** 为 true 时隐藏内部重复的模式胶囊与详情展开键，只保留统一 h-11 筛选工具条。 */
  hideViewSwitch?: boolean
  detailOpen?: boolean
  onOpenDetail?: () => void
  onOpenMaterial: (materialId: string) => void
  onOpenPaper?: (paperId: string) => void
  onImitate?: (materialId: string) => void
  onPin?: (materialId: string) => void
  onImport?: () => void
  className?: string
}

export interface ResearchCapabilitiesProps {
  modules: CapabilityModule[]
  agents?: ResearchAgent[]
  activeAgentId?: string
  onActiveAgentChange?: (agent: ResearchAgent) => void
  selectedId?: string
  onSelect: (moduleId: string) => void
  className?: string
}

export interface ResearchSkillHubProps {
  catalogImport?: ReactNode
  skills: ResearchSkillEntry[]
  /** 受控子视图：能力目录或外部开源收编。 */
  view?: "catalog" | "import"
  onViewChange?: (view: "catalog" | "import") => void
  /** 为 true 时隐藏重复的 H2 标题行，只保留统一 h-11 分类工具条。 */
  hideHeader?: boolean
  onToggleSkill?: (skillId: string, enabled: boolean) => void
  /** 点击能力库卡片时打开完整技能弹窗。 */
  onOpenSkill?: (skillId: string) => void
  onOpenCapabilities?: () => void
  className?: string
}

export interface ResearchWorkbenchProps extends ResearchCanvasActions {
  className?: string
  userName?: string
  userRole?: string
  demo?: boolean
  collapsed?: boolean
  agents?: ResearchAgent[]
  topics?: ResearchTopic[]
  edges?: ResearchEdge[]
  graphNodes?: ResearchGraphNode[]
  quickActions?: ResearchQuickAction[]
  inspirations?: ResearchInspiration[]
  materials?: ResearchMaterial[]
  retrieval?: ResearchRetrieval
  modules?: CapabilityModule[]
  skillItems?: ResearchSkillEntry[]
  checks?: ReadinessCheck[]
  dossierHeadline?: string
  dossierInterests?: string[]
  composer: ReactNode
  /** Controlled team editor supplied by the host. */
  agentHub?: ReactNode
  /** 当宿主希望把「团队配置 | 科研办公室」胶囊统一抬升至工作台顶栏正中时使用。 */
  renderAgentHub?: (view: "team" | "office") => ReactNode
  agentHubView?: "team" | "office"
  onAgentHubViewChange?: (view: "team" | "office") => void
  agentHubCount?: number
  /** Controlled catalog import/preview panel in the skills library. */
  catalogImport?: ReactNode
  /** 沉浸坞里的小版输入框；缺省使用内置极简 ResearchMiniComposer。 */
  miniComposer?: ReactNode
  onMiniSubmit?: (text: string) => void
  thread?: ReactNode
  screen?: ResearchScreen
  activeAgentId?: string
  activeTopicId?: string
  detailOpen?: boolean
  detailMode?: "side" | "full"
  detailWidth?: number
  detailTabs?: ResearchDetailTab[]
  activeDetailTabId?: string
  canvasScope?: "global" | "topic"
  skin?: ResearchSkin
  colorMode?: ResearchColorMode
  density?: ResearchDensity
  onScreenChange?: (screen: ResearchScreen) => void
  onActiveAgentChange?: (agent: ResearchAgent) => void
  onTopicChange?: (topicId: string) => void
  onOpenSession?: (sessionId: string) => void
  onDetailOpenChange?: (open: boolean) => void
  onDetailModeChange?: (mode: "side" | "full") => void
  onDetailWidthChange?: (width: number) => void
  onDetailTabsChange?: (tabs: ResearchDetailTab[]) => void
  onActiveDetailTabChange?: (tabId: string) => void
  onCanvasScopeChange?: (scope: "global" | "topic") => void
  onSkinChange?: (skin: ResearchSkin) => void
  onColorModeChange?: (mode: ResearchColorMode) => void
  onDensityChange?: (density: ResearchDensity) => void
  onExit?: () => void
  onQuickPrompt?: (prompt: string) => void
  sidebarHost?: HTMLElement | null
  stageHost?: HTMLElement | null
  /** 宿主全窗遮罩容器（`shell.overlay`），传入后模态弹窗跨越左栏与主舞台全窗居中变暗。 */
  overlayHost?: HTMLElement | null
  lineage?: ResearchSessionLineage
  onReturnToParent?: (parentSessionId: string) => void
  preferences?: ResearchPreferences
  onPreferencesChange?: (patch: Partial<ResearchPreferences>) => void
  storageRoot?: string
  researcherProfile?: ResearcherProfileData
  onSaveResearcherProfile?: (profile: ResearcherProfileData) => void
  dossierMetrics?: ResearchDossierMetrics | null
  /** 左栏宿主。见 `ResearchSidebarMode`。缺省为 `standalone`。 */
  sidebarMode?: ResearchSidebarMode
  /** 折叠或展开左栏。`host` 模式下由宿主决定宽度，这里只发请求。 */
  onToggleSidebar?: () => void
  /** 后台有子会话在跑的 Preset，在第二行亮脉冲点。 */
  runningAgentIds?: string[]
  onNewSession?: (agentId: string) => void
  onCreateTopic?: () => void
  onImitateMaterial?: (materialId: string) => void
  onPinMaterial?: (materialId: string) => void
  onImportPaper?: () => void
  papers?: ResearchPaper[]
  /** 「开始」引导页上额外的入口，与内置入口一起按 `order` 排序。 */
  detailGuides?: ResearchDetailGuide[]
  /** 打开一个资源地址。返回 false 表示块内处理（内置演示路由）。 */
  onOpenAddress?: (address: string) => boolean | void
  /** 未内置的页签种类交给外部渲染。 */
  renderDetailBody?: (tab: ResearchDetailTab) => ReactNode | undefined
  /** 外部引导入口被点选，返回要打开的页签；返回 undefined 则忽略。 */
  resolveGuide?: (guide: ResearchDetailGuide) => ResearchDetailTab | undefined
  workspaceEntries?: ResearchWorkspaceEntry[]
  workspaceDegraded?: string
  /** 变化时坞自动展开对话流（例如新消息数）。 */
  threadActivityKey?: string | number
}
