import type {
  CapabilityModule,
  ReadinessCheck,
  ResearchAgent,
  ResearchDetailTab,
  ResearchDossierMetrics,
  ResearchEdge,
  ResearchGraphNode,
  ResearchInspiration,
  ResearchMaterial,
  ResearchPaper,
  ResearchQuickAction,
  ResearchRetrieval,
  ResearchSkillEntry,
  ResearchTopic,
  ResearchWorkspaceEntry,
} from "./research-types"

export const DEMO_USER_NAME = "陈予安"
export const DEMO_USER_ROLE = "一年级研究生"

export const DEMO_AGENTS: ResearchAgent[] = [
  {
    id: "werden-supervisor",
    name: "小准 · 课题总控",
    role: "Auto",
    kind: "auto",
    tone: 1,
    description: "统筹派活。不确定找谁时，先跟小准说。",
  },
  {
    id: "werden-literature",
    name: "文献",
    role: "文献情报",
    kind: "specialist",
    tone: 2,
    description: "检索、阅读和给结论标出处。",
  },
  {
    id: "werden-ideation",
    name: "选题",
    role: "科研构想",
    kind: "specialist",
    tone: 3,
    description: "从已读文献里找缺口，提出可检验的猜想。",
  },
  {
    id: "werden-experiment",
    name: "实验",
    role: "实验设计",
    kind: "specialist",
    tone: 4,
    description: "把猜想拆成对照组和工况。",
  },
  {
    id: "werden-manuscript",
    name: "写作",
    role: "论文写作",
    kind: "specialist",
    tone: 5,
    description: "把已经有出处的判断写成段落。",
  },
  {
    id: "werden-patent",
    name: "专利",
    role: "专利交底",
    kind: "specialist",
    tone: 2,
    description: "整理技术方案与保护点。",
  },
  {
    id: "werden-presentation",
    name: "PPT",
    role: "学术演示",
    kind: "specialist",
    tone: 3,
    description: "把结论排成组会或答辩用的幻灯片。",
  },
  {
    id: "custom-aero",
    name: "气动笔记",
    role: "自定义预设",
    kind: "custom",
    tone: 4,
    description: "你在能力图里改装过的预设。演示数据，尚未写回。",
  },
]

/** 演示：后台有子会话在跑的 Preset。 */
export const DEMO_RUNNING_AGENT_IDS = ["werden-experiment"]

const surveySessions = [
  { id: "sess-survey-1", title: "乘波体前缘该不该钝化", updatedLabel: "昨天" },
]
const ideaSessions = [
  { id: "sess-idea-1", title: "钝化半径和热流的关系", updatedLabel: "今天 09:40" },
]
const experimentSessions = [
  {
    id: "sess-exp-1",
    title: "马赫 6 的三组工况",
    updatedLabel: "今天 11:05",
  },
  {
    id: "sess-exp-2",
    title: "对照：锐前缘",
    updatedLabel: "今天 11:20",
  },
]

const SHARED_SURVEY_TOPICS = [
  { id: "topic-aero", title: "临近空间乘波体前缘" },
  { id: "topic-thermal", title: "热流试验数据复核" },
]

export const DEMO_TOPICS: ResearchTopic[] = [
  {
    id: "topic-aero",
    title: "临近空间乘波体前缘",
    summary: "钝化能不能兼顾热防护和升阻比。",
    sessions: [...surveySessions, ...ideaSessions, ...experimentSessions],
    nodes: [
      {
        id: "node-survey",
        topicId: "topic-aero",
        title: "乘波体前缘文献调研",
        kind: "survey",
        state: "done",
      },
      {
        id: "node-idea",
        topicId: "topic-aero",
        title: "小半径钝化猜想",
        kind: "idea",
        state: "attention",
      },
      {
        id: "node-experiment",
        topicId: "topic-aero",
        title: "马赫 6 风洞对照",
        kind: "experiment",
        state: "running",
      },
    ],
  },
  {
    id: "topic-thermal",
    title: "热流试验数据复核",
    summary: "比对测量重复性并整理阶段数据。",
    nodes: [],
  },
  {
    id: "topic-empty",
    title: "还没开始的课题",
    summary: "空画布，用来看起步引导。",
    nodes: [],
  },
]

export const DEMO_EDGES: ResearchEdge[] = [
  { id: "edge-derives", source: "node-survey", target: "node-idea", kind: "derives" },
  { id: "edge-evidences", source: "node-survey", target: "node-experiment", kind: "evidences" },
  { id: "edge-tests", source: "node-experiment", target: "node-idea", kind: "tests" },
  { id: "edge-cross-inspires", source: "node-idea", target: "node-dataset", kind: "inspires" },
  { id: "edge-topic-inspires", source: "topic-aero", target: "topic-thermal", kind: "inspires", label: "共享 1 项 · 启发 1 项", objectIds: ["node-survey", "node-idea", "node-dataset"] },
]

export const DEMO_GRAPH_NODES: ResearchGraphNode[] = [
  {
    id: "topic-aero",
    topicId: "topic-aero",
    title: "临近空间乘波体前缘",
    kind: "topic",
    state: "running",
    sessionCount: 4,
    x: 120,
    y: 80,
  },
  {
    id: "topic-empty",
    topicId: "topic-empty",
    title: "还没开始的课题",
    kind: "topic",
    state: "idle",
    sessionCount: 0,
    x: 840,
    y: 80,
  },
  {
    id: "node-survey",
    topicId: "topic-aero",
    title: "乘波体前缘文献调研",
    kind: "survey",
    state: "done",
    placementRevision: 0,
    sharedTopics: SHARED_SURVEY_TOPICS,
    x: 80,
    y: 60,
  },
  {
    id: "node-idea",
    topicId: "topic-aero",
    title: "小半径钝化猜想",
    kind: "idea",
    state: "attention",
    placementRevision: 0,
    x: 320,
    y: 40,
  },
  {
    id: "node-experiment",
    topicId: "topic-aero",
    title: "马赫 6 风洞对照",
    kind: "experiment",
    state: "running",
    placementRevision: 0,
    x: 200,
    y: 220,
  },
  { id: "topic-thermal", topicId: "topic-thermal", title: "热流试验数据复核", kind: "topic", state: "idle", x: 480, y: 170 },
  { id: "node-survey", topicId: "topic-thermal", title: "乘波体前缘文献调研", kind: "survey", state: "done", x: 260, y: 60, sharedTopics: SHARED_SURVEY_TOPICS, placementRevision: 0 },
  { id: "node-dataset", topicId: "topic-thermal", title: "前缘温升重复试验数据", kind: "dataset", state: "done", x: 300, y: 220, placementRevision: 0, preview: { summary: "同一工况三次重复试验的温升记录。" } },
  { id: "node-dataset", topicId: "topic-aero", title: "前缘温升重复试验数据", kind: "dataset", state: "done", x: 565, y: 220, ghost: { topicId: "topic-thermal", topicTitle: "热流试验数据复核" }, preview: { summary: "同一工况三次重复试验的温升记录。" } },
  { id: "node-idea", topicId: "topic-thermal", title: "小半径钝化猜想", kind: "idea", state: "attention", x: 0, y: 210, ghost: { topicId: "topic-aero", topicTitle: "临近空间乘波体前缘" }, preview: { markdown: "先缩小局部钝化半径，再验证温升和测量重复性。" } },
]

export const DEMO_QUICK_ACTIONS: ResearchQuickAction[] = [
  { id: "qa-survey", label: "开始一次文献调研", prompt: "帮我调研乘波体前缘钝化的热流与升阻比。" },
  { id: "qa-gap", label: "找这个猜想的缺口", prompt: "小半径钝化的文献里，还缺哪一类证据？" },
  { id: "qa-experiment", label: "列一组对照实验", prompt: "给马赫 6 的前缘对照列三组工况。" },
  { id: "qa-paragraph", label: "写一段带出处的话", prompt: "用已经读过的文献，写一段关于前缘钝化的话，每句都标出处。" },
]

export const DEMO_INSPIRATIONS: ResearchInspiration[] = [
  {
    id: "insp-waverider",
    title: "乘波体为什么怕热",
    summary: "一条从热流文献走到钝化猜想的示例。",
    topicId: "topic-aero",
  },
  {
    id: "insp-tunnel",
    title: "风洞里怎么对照",
    summary: "锐前缘和钝前缘各跑一组，看升阻比掉多少。",
    topicId: "topic-aero",
  },
  {
    id: "insp-empty",
    title: "从一张白纸开始",
    summary: "打开一个还没有节点的课题。",
    topicId: "topic-empty",
  },
]

export const DEMO_MATERIALS: ResearchMaterial[] = [
  { id: "mat-fig-1", title: "前缘热流云图", kind: "figure", aspect: "tall", caption: "马赫 6，钝化半径 2 mm 驻点热流分布与激波脱体距离。演示图。", topicId: "topic-aero", page: 5, paperTitle: "Waverider leading-edge heating" },
  { id: "mat-fig-2", title: "升阻比随半径变化", kind: "figure", aspect: "wide", caption: "半径增大后升阻比下降曲线，对比锐前缘基准。演示图。", topicId: "topic-aero", page: 7, paperTitle: "Blunted waveriders at Mach 6" },
  { id: "mat-table-1", title: "三组工况表", kind: "table", aspect: "medium", caption: "钝化半径、马赫数、迎角与雷诺数对照矩阵。演示表。", topicId: "topic-aero", page: 3, paperTitle: "Blunted waveriders at Mach 6" },
  { id: "mat-method-1", title: "风洞测热步骤", kind: "method", aspect: "tall", caption: "红外测温标定流程，采样 200 Hz，热流反演与噪声滤波步骤。演示摘要。", topicId: "topic-aero", page: 4, paperTitle: "Infrared thermography in hypersonic tunnels" },
  { id: "mat-table-2", title: "文献热流对照", kind: "table", aspect: "square", caption: "四篇核心文献的峰值热流与前缘定义对比。演示表。", topicId: "topic-aero", page: 9, paperTitle: "Waverider leading-edge heating" },
  { id: "mat-method-2", title: "网格加密准则", kind: "method", aspect: "wide", caption: "前缘附面层第一层高度 y+ 取法与无量纲雷诺数校验。演示摘要。", topicId: "topic-aero", page: 6, paperTitle: "Blunted waveriders at Mach 6" },
  { id: "mat-fig-3", title: "激波层温度剖面", kind: "figure", aspect: "square", caption: "不同迎角下前缘驻点法向温度梯度对比。演示图。", topicId: "topic-aero", page: 11, paperTitle: "Waverider leading-edge heating" },
  { id: "mat-fig-4", title: "多目标帕累托前沿", kind: "figure", aspect: "medium", caption: "峰值热流下降率与升阻比损失之间的折中边界。演示图。", topicId: "topic-aero", page: 14, paperTitle: "Blunted waveriders at Mach 6" },
]

export const DEMO_SKILL_ITEMS: ResearchSkillEntry[] = [
  {
    id: "skill-arxiv",
    name: "arXiv 与 Semantic Scholar 检索",
    category: "文献检索",
    kind: "mcp",
    summary: "按关键词、DOI 或引文网络抓取论文元数据与开放获取 PDF。",
    enabled: true,
    status: "ready",
    tone: 1,
  },
  {
    id: "skill-pdf-parse",
    name: "结构化 PDF 版面解析",
    category: "文献检索",
    kind: "mcp",
    summary: "把论文拆成带页码、图表与公式锚点的可引用段落。",
    enabled: true,
    status: "failed",
    tone: 2,
  },
  {
    id: "skill-citation-audit",
    name: "出处一致性审计",
    category: "证据审计",
    kind: "skill",
    summary: "在写入报告前逐句校验每条学术结论是否能回溯到原文锚点。",
    enabled: true,
    status: "ready",
    tone: 3,
  },
  {
    id: "skill-matrix",
    name: "实验工况矩阵生成",
    category: "实验与代码",
    kind: "skill",
    summary: "自动拆解对照组、变量边界与误差敏感性分析清单。",
    enabled: true,
    status: "ready",
    tone: 4,
  },
  {
    id: "skill-local-rag",
    name: "本地多模态素材检索",
    category: "文献检索",
    kind: "connector",
    summary: "对本地论文图表建立语义与图像索引，支持以图搜图。",
    enabled: false,
    status: "missing",
    tone: 5,
  },
  {
    id: "skill-latex",
    name: "LaTeX 排版与 BibTeX 核对",
    category: "写作与排版",
    kind: "skill",
    summary: "将带出处的段落导出为期刊模板，并核验参考文献条目格式。",
    enabled: true,
    status: "ready",
    tone: 1,
  },
]

export const DEMO_PAPERS: ResearchPaper[] = [
  { id: "paper-heating", title: "Waverider leading-edge heating", authors: "Zhang, Li", venue: "AIAA Journal", year: 2021, stage: "ready", topicIds: ["topic-aero"] },
  { id: "paper-blunted", title: "Blunted waveriders at Mach 6", authors: "Wang et al.", venue: "Acta Astronautica", year: 2023, stage: "needs-parse", topicIds: ["topic-aero"] },
  { id: "paper-thermo", title: "Infrared thermography in hypersonic tunnels", authors: "Chen, Zhou", venue: "Exp. Fluids", year: 2019, stage: "needs-fulltext", topicIds: [] },
]

export const DEMO_RETRIEVAL: ResearchRetrieval = {
  mode: "keyword",
  degraded: true,
  reason: "语义检索不可用，当前是关键词结果",
}

export const DEMO_MODULES: CapabilityModule[] = [
  { id: "mod-core", slot: "core", kind: "persona", title: "小准", summary: "总控。决定把一件事交给哪一个分身。", status: "ready" },
  { id: "mod-cabin", slot: "cabin", kind: "persona", title: "文献人格", summary: "先找原文，再下判断。", status: "ready" },
  { id: "mod-prompt", slot: "cabin", kind: "prompt", title: "出处优先提示词", summary: "每条结论先给出处，再给判断。", status: "ready" },
  { id: "mod-wing", slot: "wing", kind: "persona", title: "写作人格", summary: "只写已经有出处的句子。", status: "ready" },
  { id: "mod-skill", slot: "hardpoint", kind: "skill", title: "出处审计", summary: "挂架上的一项技能。演示，尚未写回预设。", status: "ready" },
  { id: "mod-mcp", slot: "hardpoint", kind: "mcp", title: "本地论文库", summary: "挂架上的一个 MCP。演示，尚未连接。", status: "missing" },
  { id: "mod-parse", slot: "hardpoint", kind: "mcp", title: "解析服务", summary: "把 PDF 变成可引用的段落。演示，服务没有响应。", status: "failed" },
]

export const DEMO_CHECKS: ReadinessCheck[] = [
  { id: "check-workspace", label: "数据目录", status: "ready", detail: "已选定一个本地目录，课题和论文都会放在这里。" },
  { id: "check-model", label: "模型凭据", status: "missing", detail: "还没有可用的模型密钥。对话目前是演示，不会真正发给模型。" },
  { id: "check-parse", label: "解析服务", status: "failed", detail: "解析服务没有响应。导入的 PDF 暂时不能变成可引用的段落。" },
]

export const DEMO_DETAIL_TABS: ResearchDetailTab[] = [
  {
    id: "tab-survey",
    kind: "survey",
    address: "werden:survey/tab-survey",
    version: 2,
    title: "乘波体前缘钝化气动热与升阻比权衡调研综述",
    sourceLabel: "调研报告 v2 · 2 处已核实原文 + 1 处仅摘要级证据",
    outline: ["研究问题", "主流钝化构型对照", "前缘半径定义分歧", "下一步实验建议"],
    paragraphs: [
      "在马赫 6 高超声速流场下，前缘钝化半径从 0.5 mm 增至 3.0 mm 可使驻点峰值热流下降约 38%–45%，但整机升阻比同步损失约 11%–16%。",
      "交叉核对已入库文献发现：Zhang & Li (2021) 按前缘局部曲率半径无量纲化，而 Wang et al. (2023) 按机身基准长度折算，不能直接做线性差值。",
      "红外热像标定流程（Chen & Zhou, 2019）目前仅获取到公开摘要，采样频率细节需补齐全文 PDF 后再写入正式实验方案。",
    ],
    comparisons: [
      {
        id: "cmp-1",
        claim: "前缘钝化半径从 0.5 mm 增至 3.0 mm 时，马赫 6 驻点峰值热流下降约 38%–45%。",
        anchorId: "anc-1",
        paperTitle: "Waverider leading-edge heating (AIAA J., 2021)",
        page: 4,
        precision: "block",
        state: "verified",
        quote: "Increasing the leading-edge bluntness radius from 0.5 mm to 3.0 mm at Mach 6 reduces peak stagnation-point heat flux by 38% to 45% across the tested Reynolds sweep.",
      },
      {
        id: "cmp-2",
        claim: "钝化带来的激波脱体效应导致总压恢复下降，升阻比相较锐前缘基准损失 11%–16%。",
        anchorId: "anc-2",
        paperTitle: "Blunted waveriders at Mach 6 (Acta Astronaut., 2023)",
        page: 7,
        precision: "page",
        state: "verified",
        quote: "Bow-shock detachment induced by leading-edge blunting incurs an 11%–16% lift-to-drag ratio penalty relative to the sharp-leading-edge baseline.",
      },
      {
        id: "cmp-3",
        claim: "风洞红外测温采样率标称为 200 Hz（仅来自公开摘要，待获取全文核实传感器响应时间）。",
        anchorId: "anc-3",
        paperTitle: "Infrared thermography in hypersonic tunnels (Exp. Fluids, 2019)",
        precision: "text-only",
        state: "abstract_only",
        quote: "Abstract: Surface heat-flux histories are reconstructed via 200 Hz infrared thermography in a Mach 6 blowdown tunnel.",
      },
    ],
    anchors: [
      {
        id: "anc-1",
        label: "驻点热流随钝化半径衰减区间",
        page: 4,
        precision: "block",
        state: "verified",
        parseEngine: "mineru",
        quote: "Increasing the leading-edge bluntness radius from 0.5 mm to 3.0 mm at Mach 6 reduces peak stagnation-point heat flux by 38% to 45%.",
      },
      {
        id: "anc-2",
        label: "激波脱体与升阻比损失对照",
        page: 7,
        precision: "page",
        state: "verified",
        parseEngine: "pdfjs",
        quote: "Bow-shock detachment induced by leading-edge blunting incurs an 11%–16% lift-to-drag ratio penalty.",
      },
      {
        id: "anc-3",
        label: "红外热像采样率（仅公开摘要）",
        precision: "text-only",
        state: "abstract_only",
        parseEngine: "abstract",
        quote: "Abstract: Surface heat-flux histories are reconstructed via 200 Hz infrared thermography.",
      },
    ],
    citation: "乘波体前缘钝化气动热与升阻比权衡调研综述 (v2)，含 3 条可回溯 SourceAnchor。",
  },
  {
    id: "tab-paper",
    kind: "paper",
    address: "werden:paper/tab-paper",
    title: "Waverider leading-edge heating",
    sourceLabel: "AIAA Journal, 2021 · MinerU 版面精排 · 第 4 页",
    outline: ["摘要", "实验矩阵", "热流曲线", "误差带"],
    paragraphs: [
      "本文在马赫 6 暂冲式高超声速风洞中系统测量了乘波体前缘不同局部曲率半径下的驻点热流分布。",
      "第 4 页图 3 给出 0.5 mm 至 3.0 mm 四组前缘构型的无量纲斯坦顿数曲线，是本课题热防护权衡的核心定量依据。",
    ],
    anchors: [
      {
        id: "anc-p4",
        label: "第 4 页 图 3 · 斯坦顿数与热流曲线",
        page: 4,
        precision: "block",
        state: "verified",
        parseEngine: "mineru",
        quote: "Figure 3: Nondimensional Stanton number distribution along the stagnation line for r = 0.5, 1.0, 2.0, and 3.0 mm.",
      },
    ],
    citation: "Zhang, Li. Waverider leading-edge heating. AIAA Journal, 2021.",
  },
]

export const DEMO_DOSSIER_METRICS: ResearchDossierMetrics = {
  isDemoSample: true,
  papersCount: 18,
  parsedPapersCount: 14,
  deliverablesCount: 6,
  anchors: {
    verified: 42,
    stale: 2,
    abstractOnly: 5,
    unverified: 0,
  },
  totalTokens: 284_500,
  totalSessions: 9,
  activityDays: [
    { date: "11-27", runs: 2, verifiedCitations: 4 },
    { date: "11-28", runs: 5, verifiedCitations: 9 },
    { date: "11-29", runs: 1, verifiedCitations: 2 },
    { date: "11-30", runs: 0, verifiedCitations: 0 },
    { date: "12-01", runs: 4, verifiedCitations: 7 },
    { date: "12-02", runs: 6, verifiedCitations: 11 },
    { date: "12-03", runs: 3, verifiedCitations: 4 },
    { date: "12-04", runs: 5, verifiedCitations: 5 },
  ],
  agentUsage: [
    { agentId: "werden-supervisor", name: "小准 · 课题总控", runs: 11, tokens: 96_000, tone: 1 },
    { agentId: "werden-literature", name: "文献情报分身", runs: 9, tokens: 128_500, tone: 2 },
    { agentId: "werden-experiment", name: "实验设计分身", runs: 6, tokens: 60_000, tone: 4 },
  ],
}

/** 演示：单一全局数据仓 `<UserScienceRoot>` 目录结构。 */
export const DEMO_WORKSPACE_ENTRIES: ResearchWorkspaceEntry[] = [
  { path: "topics", kind: "folder" },
  { path: "topics/hypersonic-waverider", kind: "folder", topicId: "topic-aero" },
  {
    path: "topics/hypersonic-waverider/survey-report.md",
    kind: "file",
    topicId: "topic-aero",
    preview: "# 乘波体前缘钝化气动热与升阻比权衡调研综述\n\n前缘钝化半径增至 3.0 mm 时峰值热流下降 38%–45% [[cite:anc-1]]，升阻比损失 11%–16% [[cite:anc-2]]。",
  },
  {
    path: "topics/hypersonic-waverider/experiment-matrix.md",
    kind: "file",
    topicId: "topic-aero",
    preview: "# 马赫 6 风洞对照工况矩阵\n\n对照锐前缘与 r = 1.5 mm / 3.0 mm 三组模型。",
  },
  { path: "library", kind: "folder" },
  {
    path: "library/papers/paper-heating/paper.json",
    kind: "file",
    preview: "{ \"title\": \"Waverider leading-edge heating\", \"parseEngine\": \"mineru\" }",
  },
  {
    path: "library/materials/mat-table-1/card.json",
    kind: "file",
    topicId: "topic-aero",
    preview: "{ \"kind\": \"table\", \"page\": 3 }",
  },
  { path: ".werden", kind: "folder" },
]

export const DEMO_WORKSPACE_DEGRADED = "未接通 · 演示目录。真实文件列表要等科研服务接上。"

export const DEMO_DOSSIER_HEADLINE = "在做临近空间飞行器的气动与热防护，想把每句判断都对回原文。"

export const DEMO_DOSSIER_INTERESTS = ["乘波体前缘", "热流测量", "带出处的写作"]

export const DEMO_LINK_SURVEY = "werden:survey/tab-survey"
export const DEMO_LINK_PAPER = "werden:paper/tab-paper"
