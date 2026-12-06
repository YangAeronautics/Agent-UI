import type {
  CapabilityModule,
  ReadinessCheck,
  ResearchAgent,
  ResearchDetailTab,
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

export const DEMO_TOPICS: ResearchTopic[] = [
  {
    id: "topic-aero",
    title: "临近空间乘波体前缘",
    summary: "钝化能不能兼顾热防护和升阻比。",
    nodes: [
      {
        id: "node-survey",
        topicId: "topic-aero",
        title: "乘波体前缘文献调研",
        kind: "survey",
        state: "done",
        sessionCount: surveySessions.length,
        sessions: surveySessions,
      },
      {
        id: "node-idea",
        topicId: "topic-aero",
        title: "小半径钝化猜想",
        kind: "idea",
        state: "attention",
        sessionCount: ideaSessions.length,
        sessions: ideaSessions,
      },
      {
        id: "node-experiment",
        topicId: "topic-aero",
        title: "马赫 6 风洞对照",
        kind: "experiment",
        state: "running",
        sessionCount: experimentSessions.length,
        sessions: experimentSessions,
      },
    ],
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
  { id: "edge-topic-inspires", source: "topic-aero", target: "topic-empty", kind: "inspires" },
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
    x: 460,
    y: 80,
  },
  {
    id: "node-survey",
    topicId: "topic-aero",
    title: "乘波体前缘文献调研",
    kind: "survey",
    state: "done",
    sessionCount: 1,
    x: 80,
    y: 60,
  },
  {
    id: "node-idea",
    topicId: "topic-aero",
    title: "小半径钝化猜想",
    kind: "idea",
    state: "attention",
    sessionCount: 1,
    x: 320,
    y: 40,
  },
  {
    id: "node-experiment",
    topicId: "topic-aero",
    title: "马赫 6 风洞对照",
    kind: "experiment",
    state: "running",
    sessionCount: 2,
    x: 200,
    y: 220,
  },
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
    title: "乘波体前缘文献调研",
    sourceLabel: "演示报告 · 3 条出处",
    outline: ["问题", "已读文献", "分歧", "下一步"],
    paragraphs: [
      "这是一份演示报告。它不是模型刚刚写出来的。",
      "已读文献把前缘钝化同时和热流下降、升阻比下降连在一起。半径怎么取，三篇文献不一致。",
      "下一轮要回到原文的图注，确认半径的定义是不是同一套。",
    ],
    anchors: [
      { id: "anc-1", label: "热流曲线", page: 4, precision: "block", quote: "heat flux decreases with nose radius" },
      { id: "anc-2", label: "升阻比", page: 7, precision: "page" },
      { id: "anc-3", label: "半径定义", precision: "text-only" },
    ],
    citation: "演示报告《乘波体前缘文献调研》，3 条出处。",
    markdown: [
      "## 问题",
      "前缘钝化半径增大后，升阻比下降多少？",
      "",
      "热流随鼻尖半径下降，见 [[paper:tab-paper|Zhang 2021]]。",
      "",
      "$$L/D \\propto r^{-0.2}$$",
      "",
      "半径定义还没有对齐，见文末参考文献。",
    ].join("\n"),
    reportVersions: [
      { id: "v2", label: "v2 · 补了升阻比" },
      { id: "v1", label: "v1 · 只有热流" },
    ],
    auditStatus: "unsourced",
    references: [
      { id: "ref-1", label: "Zhang, Li. Waverider leading-edge heating. 2021.", address: "werden:paper/tab-paper" },
      { id: "ref-2", label: "Chen. Nose radius and lift-to-drag. 2019.", address: "werden:anchor/anc-2" },
    ],
  },
  {
    id: "tab-paper",
    kind: "paper",
    address: "werden:paper/tab-paper",
    title: "Waverider leading-edge heating",
    sourceLabel: "AIAA Journal · 2021",
    doi: "10.2514/1.J059991",
    arxiv: "2103.01420",
    parseVersions: [
      { id: "parse-2", label: "解析 v2 · 页级块" },
      { id: "parse-1", label: "解析 v1 · 仅题录" },
    ],
    bibtex: "@article{zhang2021waverider, title={Waverider leading-edge heating}, year={2021}}",
    fullTextAvailable: true,
    conclusions: [
      {
        id: "row-heat",
        claim: "鼻尖半径增大后，驻点热流下降。",
        quote: "heat flux decreases with nose radius",
        page: 4,
        precision: "block",
        anchorId: "anc-1",
      },
      {
        id: "row-ld",
        claim: "升阻比随半径增大而下降，但实验只覆盖锐前缘。",
        quote: "L/D falls as the leading edge is blunted",
        page: 7,
        precision: "page",
        anchorId: "anc-2",
      },
    ],
    citation: "Zhang, Li. Waverider leading-edge heating. AIAA Journal, 2021.",
  },
  {
    id: "tab-paper-bare",
    kind: "paper",
    address: "werden:paper/tab-paper-bare",
    title: "仅有题录的预印本",
    doi: "10.48550/arXiv.2401.00001",
    arxiv: "2401.00001",
    fullTextAvailable: false,
    bibtex: "@article{bare2024, title={Metadata only}, year={2024}}",
  },
  {
    id: "anc-1",
    kind: "anchor",
    address: "werden:anchor/anc-1",
    title: "热流曲线",
    sourceLabel: "Waverider leading-edge heating · 第 4 页",
    conclusions: [
      {
        id: "anc-row",
        claim: "热流随鼻尖半径下降。",
        quote: "heat flux decreases with nose radius",
        page: 4,
        precision: "quote-only",
        anchorId: "anc-1",
      },
    ],
  },
  {
    id: "tab-node",
    kind: "node",
    address: "werden:node/tab-node",
    title: "前缘钝化半径",
    nodeKind: "survey",
    nodeState: "attention",
    boundSessions: [
      { id: "sess-1", title: "对照三篇文献的半径定义", updatedLabel: "今天 09:20" },
      { id: "sess-2", title: "热流曲线摘录", updatedLabel: "昨天" },
    ],
    linkedArtifacts: [
      { id: "art-survey", title: "乘波体前缘文献调研", address: "werden:survey/tab-survey" },
    ],
    upstream: [{ id: "up-paper", title: "Waverider leading-edge heating", address: "werden:paper/tab-paper" }],
    downstream: [{ id: "down-idea", title: "小半径钝化猜想", address: "werden:node/tab-node" }],
  },
  {
    id: "tab-material",
    kind: "material",
    address: "werden:material/tab-material",
    title: "图 3 热流曲线",
    materialPage: 4,
    paperAddress: "werden:paper/tab-paper",
    materialTags: ["热流", "前缘", "图"],
    citedTopics: [{ id: "topic-aero", title: "乘波体前缘" }],
  },
]

/** 演示：工作区文件。后端还没有目录列举接口，所以只是夹具。 */
export const DEMO_WORKSPACE_ENTRIES: ResearchWorkspaceEntry[] = [
  { path: "objects", kind: "folder" },
  { path: "objects/obj-survey-01", kind: "folder", topicId: "topic-aero" },
  { path: "objects/obj-survey-01/draft/report.md", kind: "file", topicId: "topic-aero", preview: "# 乘波体前缘文献调研\n\n演示文件。三篇文献的半径定义还没对齐。" },
  { path: "objects/obj-idea-01/draft/idea.md", kind: "file", topicId: "topic-aero", preview: "# 小半径钝化猜想\n\n演示文件。" },
  { path: "library", kind: "folder" },
  { path: "library/papers/paper-heating/paper.json", kind: "file", preview: "{ \"title\": \"Waverider leading-edge heating\" }" },
  { path: "library/materials/mat-table-1/card.json", kind: "file", topicId: "topic-aero", preview: "{ \"kind\": \"table\" }" },
]

export const DEMO_WORKSPACE_DEGRADED = "未接通 · 演示目录。真实文件列表要等科研服务接上。"

export const DEMO_DOSSIER_HEADLINE = "在做临近空间飞行器的气动与热防护，想把每句判断都对回原文。"

export const DEMO_DOSSIER_INTERESTS = ["乘波体前缘", "热流测量", "带出处的写作"]

export const DEMO_LINK_SURVEY = "werden:survey/tab-survey"
export const DEMO_LINK_PAPER = "werden:paper/tab-paper"
