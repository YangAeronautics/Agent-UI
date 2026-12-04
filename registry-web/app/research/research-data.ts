import type { AgentThreadMessage } from "@/registry/blocks/agent-ui/agent-chat-thread"
import type { AgentTaskGroup } from "@/registry/motion/text/agent-task-list"

export type Mode = "chat" | "work"
export type Screen = "home" | "thread" | "task" | "profile"
export type ToolStage = "approval" | "running" | "settled" | "denied"
export type WorkId = "humidity" | "citations" | "manuscript"

export interface ProjectItem {
  id: string
  name: string
}

export interface WorkItem {
  id: WorkId
  title: string
  tags: string[]
  brief: string[]
  reply: string
  delivery: string
}

export interface CorridorCase {
  id: string
  title: string
  detail: string
  prompt: string
}

export interface RailApp {
  id: string
  name: string
  detail: string
}

export const PROJECTS: ProjectItem[] = [
  { id: "perovskite", name: "钙钛矿界面稳定性" },
  { id: "citations", name: "高被引路径分析" },
  { id: "humidity", name: "湿度循环实验记录" },
  { id: "manuscript", name: "综述手稿结构" },
  { id: "opendata", name: "开放数据核对" },
  { id: "repro", name: "复现实验清单" },
]

export const COLLAPSED_PROJECT_COUNT = 4

export const CHAT_LENSES = [
  {
    id: "review",
    label: "深度综述",
    prompt: "把近五年钙钛矿界面退化的说法收成一张证据表，并标出互相矛盾的结论。",
  },
  {
    id: "paper",
    label: "论文精读",
    prompt: "精读当前课题里被引用最多的三篇论文，只保留能回到原文的句子。",
  },
  {
    id: "repro",
    label: "复现实验",
    prompt: "按现有实验记录写一份可复现的湿度循环对照，写明没测到的量。",
  },
  {
    id: "table",
    label: "数据表",
    prompt: "把湿度、温度和界面电阻收成一张表，空着的格子不要填推测值。",
  },
  {
    id: "chart",
    label: "图表",
    prompt: "用现有数据画界面电阻随湿度变化的图，并注明每一点的样本数。",
  },
  {
    id: "write",
    label: "写作",
    prompt: "把已核对的证据写成综述的一节，每句判断后面留出质疑。",
  },
] as const

export const WORK_FILTERS = [
  "推荐",
  "论文",
  "专业综述",
  "复现实验",
  "看板",
  "图表",
] as const

export type WorkFilter = (typeof WORK_FILTERS)[number]

export const WORKS: WorkItem[] = [
  {
    id: "humidity",
    title: "湿度循环后的界面退化",
    tags: ["复现实验", "图表"],
    brief: [
      "根据本组的湿度循环记录，整理界面电阻随相对湿度变化的证据，并标出还不能下结论的地方。",
      "对照要分开写：干燥氮气、实验室空气、以及没有记录预处理的批次。不要把缺失的数据补成平滑曲线。",
      "交付一张证据表、一段可复现的条件说明，以及三条仍应质疑的判断。",
    ],
    reply:
      "证据表和条件说明已经放在右侧。能重复看到的是：相对湿度从 20% 升到 80% 时，界面电阻下降，回到干燥后没有完全恢复。仍应质疑的是样本量、未记录的预处理，以及干燥氮气对照只做了两个批次。",
    delivery: "证据表 · 条件说明 · 三条质疑",
  },
  {
    id: "citations",
    title: "高被引路径上的引用星图",
    tags: ["论文", "图表"],
    brief: [
      "从当前课题的文献夹出发，画出被反复引用的路径，区分原句、转述和只出现在引言里的判断。",
      "路径要能点回文献夹里的条目。演示数据不会伪装成正式发表的引用统计。",
    ],
    reply:
      "右侧是一张演示用的引用星图。中心节点是本组正在核对的界面退化判断，周围三条路径分别来自原句、综述转述和引言中的背景句。转述路径不能当作新的实验证据。",
    delivery: "引用星图 · 三条路径",
  },
  {
    id: "manuscript",
    title: "综述手稿：证据与质疑",
    tags: ["专业综述", "论文"],
    brief: [
      "把已经核对过的证据写成手稿的一节。每一句判断后面留下质疑，没有出处的句子单独标出。",
      "这一节服务的是课题内部讨论，不是可直接投稿的文本。",
    ],
    reply:
      "手稿第三节已经打开。判断和质疑写在同一页里，没有出处的句子用单独的标记留着，没有被改写成确定的结论。",
    delivery: "手稿第三节",
  },
]

export const CORRIDOR: CorridorCase[] = [
  {
    id: "conflict",
    title: "三篇说法不一致",
    detail: "收成一张证据表，不先选边",
    prompt: "把三篇对界面退化原因说法不一致的记录收成一张表，先并列，再写我能质疑的点。",
  },
  {
    id: "protocol",
    title: "补一份对照方案",
    detail: "湿度循环还缺干燥氮气",
    prompt: "为湿度循环实验补一份对照方案，写清气氛、停留时间和现在还没测的量。",
  },
  {
    id: "orphan",
    title: "没有出处的句子",
    detail: "从手稿里挑出来",
    prompt: "检查综述手稿里没有出处的句子，列出来，不要替它们补文献。",
  },
  {
    id: "appendix",
    title: "收成复现附录",
    detail: "实验记录变成别人能重做的步骤",
    prompt: "把现有湿度循环记录收成一份复现附录，缺的步骤用空白而不是猜测填上。",
  },
]

export const RAIL_START = [
  { id: "library", label: "文献库" },
  { id: "files", label: "项目文件夹" },
  { id: "board", label: "实验看板" },
  { id: "apps", label: "应用" },
] as const

export const RAIL_APPS: RailApp[] = [
  { id: "arxiv", name: "arXiv", detail: "预印本与未核对的新说法" },
  { id: "zotero", name: "Zotero", detail: "课题组文献夹" },
  { id: "github", name: "GitHub", detail: "复现脚本与数据仓库" },
  { id: "overleaf", name: "Overleaf", detail: "正在写的手稿" },
  { id: "eln", name: "实验记录本", detail: "湿度、温度和批次" },
  { id: "data", name: "开放数据", detail: "只读的补充数据" },
]

export const PLUGINS = [
  { id: "search", label: "文献检索" },
  { id: "eln", label: "实验记录" },
  { id: "cite", label: "引用核对" },
] as const

export const EFFORTS = ["快速", "进阶", "仔细"] as const

export const RESEARCH_STEPS = [
  "把问题收成一句可质疑的构想",
  "只保留能回到原文或记录的证据",
  "写下对照实验，空着没测的量",
  "专门列出仍应质疑的判断",
] as const

const TASKS: AgentTaskGroup[] = [
  {
    title: "已把问题收成可质疑的构想",
    runningTitle: "正在收束构想…",
    steps: [
      { label: "去掉无法检验的形容词", chips: [{ label: "构想" }] },
      { label: "写成一句可以被记录反驳的话" },
    ],
  },
  {
    title: "已核对三条能回到材料的证据",
    runningTitle: "正在核对证据…",
    steps: [
      {
        label: "对照文献夹与实验记录",
        sources: [
          { title: "湿度循环批次记录", domain: "实验记录本", kind: "doc" },
          { title: "界面退化说法摘录", domain: "课题组文献夹", kind: "doc" },
          { title: "演示用引用路径", domain: "星图", kind: "web" },
        ],
      },
    ],
  },
  {
    title: "已写下对照，并留出没测的量",
    runningTitle: "正在写对照…",
    steps: [
      {
        label: "分开干燥氮气、实验室空气和未记录预处理",
        query: "RH 20% → 80%",
      },
    ],
  },
  {
    title: "已列出仍应质疑的判断",
    runningTitle: "正在找反例…",
    steps: [{ label: "样本量、预处理和对照批次都还不够" }],
  },
]

function answerBody(prompt: string): string {
  if (prompt.includes("湿度") || prompt.includes("对照")) {
    return `针对「${prompt}」\n\n目前记录里重复出现的是：相对湿度升高时界面电阻下降，回到干燥后没有完全恢复。干燥氮气对照只覆盖了两个批次，不能把这条写成对所有气氛都成立。\n\n仍应质疑的是样本量、未写入记录的预处理，以及被综述转述过、但实验记录里没有的原因解释。`
  }
  if (prompt.includes("引用") || prompt.includes("高被引") || prompt.includes("论文")) {
    return `针对「${prompt}」\n\n引用路径分成三层：原文中的测量句、综述里的转述、引言里的背景句。只有第一层能当作证据。转述看起来更确定，是因为它丢掉了样本量和气氛。\n\n仍应质疑的是：星图用的是课题组文献夹里的演示条目，不是正式的引文数据库统计。`
  }
  if (prompt.includes("手稿") || prompt.includes("综述") || prompt.includes("出处") || prompt.includes("写作")) {
    return `针对「${prompt}」\n\n手稿里能留的句子，是后面跟着记录或文献夹条目的判断。没有出处的句子被单独列开，没有补上猜测的引用。\n\n仍应质疑的是：并列了互相矛盾的说法之后，这一节还没有资格选一个胜出的机制。`
  }
  return `针对「${prompt}」\n\n这一轮按构想、证据、实验、质疑走完。构想被收成一句可以被记录反驳的话；证据只保留实验记录和文献夹里能点回去的内容；对照写明了没测的量。\n\n仍应质疑的是：演示材料不能代替你自己的原始数据，缺的格子应继续空着。`
}

export function buildThread(
  prompt: string,
  withFile: boolean,
  stage: ToolStage,
  seed: number
): AgentThreadMessage[] {
  const settled = stage === "settled" || stage === "denied"
  return [
    {
      id: "marker",
      role: "marker",
      markerLabel: "已挂载界面化学组的文献夹与实验记录",
      parts: [],
    },
    {
      id: "user",
      role: "user",
      parts: [
        ...(withFile
          ? [
              {
                type: "attachment" as const,
                files: [
                  {
                    id: "humidity-log",
                    name: "humidity-log.pdf",
                    meta: "1.2 MB · 实验记录",
                    kind: "doc" as const,
                  },
                ],
              },
            ]
          : []),
        { type: "text" as const, text: prompt },
      ],
    },
    {
      id: `assistant-${seed}`,
      role: "assistant",
      authorLabel: "科研智能体 · Prism",
      streaming: !settled,
      metricsLabel: settled ? "构想 · 证据 · 实验 · 质疑" : undefined,
      parts: [
        {
          type: "reasoning",
          id: "reason",
          status: "done",
          duration: "一轮",
          text: "先把问题收成可以检验的一句，再只使用能回到实验记录或文献夹的内容。对照要写出没做的部分。最后专门找这句判断站不住的地方。",
        },
        {
          type: "task-list",
          id: "tasks",
          tasks: TASKS,
          run: false,
          revealed: 99,
          workingLabel: settled ? false : "等待核对命令的批准…",
        },
        {
          type: "tool-call",
          id: "tool-edit",
          toolName: "edit_file",
          title: "在湿度循环协议里补上对照，并留出没测的量",
          status: "completed",
          duration: "140ms",
          filePath: "lab/humidity-protocol.md",
          startLine: 12,
          defaultOpen: stage === "approval",
          diffLines: [
            { text: "对照气氛" },
            { text: "  实验室空气", variant: "removed" },
            { text: "  干燥氮气，每档 30 min", variant: "added" },
            { text: "  未记录预处理的批次：留空", variant: "highlighted" },
          ],
        },
        {
          type: "tool-call",
          id: "tool-check",
          toolName: "run_command",
          title: "核对实验记录里没有写气氛的批次",
          status:
            stage === "approval"
              ? "approval-requested"
              : stage === "running"
                ? "running"
                : stage === "denied"
                  ? "denied"
                  : "completed",
          duration: stage === "settled" ? "640ms" : undefined,
          command: "pnpm research check humidity-log.pdf --empty-cells",
          terminalOutput:
            stage === "running"
              ? "正在读取实验记录…\n  ⋯ 跳过没有气氛字段的批次"
              : stage === "settled"
                ? "✓ 已核对 14 个批次\n  ✓ 6 个批次写明了干燥氮气\n  ✓ 3 个批次没有气氛，格子保持空白"
                : undefined,
          exitCode: stage === "settled" ? 0 : undefined,
        },
        ...(stage === "settled"
          ? [{ type: "text" as const, text: answerBody(prompt) }]
          : stage === "denied"
            ? [
                {
                  type: "text" as const,
                  text: "已按你的决定跳过这条核对命令。协议补丁还留在 lab/humidity-protocol.md，没有把缺的气氛填上。",
                },
              ]
            : []),
      ],
    },
  ]
}

export function followUpReply(text: string): AgentThreadMessage {
  return {
    id: `follow-${text.slice(0, 12)}`,
    role: "assistant",
    authorLabel: "科研智能体 · Prism",
    streaming: false,
    metricsLabel: "沿用同一轮证据",
    parts: [
      {
        type: "text",
        text: `顺着上一轮的证据看「${text}」。新的说法如果不能回到实验记录或文献夹，就先放在质疑里，不写进判断。`,
      },
    ],
  }
}
