"use client"

/**
 * 科研市场画廊演示：用内存假后端实现 `ResearchMarketClient`。
 * 社区条目摘自 `YangAeronautics/werden-science-community` 的 `registry.json`（2026-12-22），
 * 预览里的成员、权限与 SKILL.md 正文是演示值。
 */

import * as React from "react"

import {
  ResearchMarket,
  type AgentImportPreview,
  type CommunityItem,
  type ResearchMarketClient,
  type ResearchMarketMode,
  type SkillImportPreview,
  type WorkshopPack,
  type WorkshopPackPreview,
} from "@/registry/blocks/agent-ui/research-workbench/research-market"

const COMMUNITY: CommunityItem[] = [
  {
    kind: "agent",
    id: "community/yangaeronautics/medical-cohort-lead",
    version: "1.1.0",
    name: "医学老年公共队列科研旗舰包 · 智能体团队",
    description:
      "医学老年公共队列研究智能体团队：总控、构想、MVP 分层试跑、正式统计与独立只读质量审计；含方法学 Skill 说明。社区轻量包不包含数据集、CLI 与 Python 脚本。",
    license: "MIT",
    publisher: "Werden Science",
    sha256: "de2cfd2b5cc1d6f4e3afa6c313dc91467515ec870d0c4cffa37f0ee3424b9778",
    bytes: 58036,
    path: "packages/yangaeronautics/medical-cohort-lead/1.1.0/agent.werden-agent.zip",
  },
  {
    kind: "agent",
    id: "community/yangaeronautics/tcm-study-lead",
    version: "1.0.0",
    name: "中医临床辨证队列科研样板包 · 智能体团队",
    description:
      "中医临床辨证队列研究智能体团队：总控、辨证疗效统计员与独立只读审计员；含证候统计方法学 Skill 说明。社区轻量包不包含数据集、CLI 与 Python 脚本。",
    license: "MIT",
    publisher: "Werden Science",
    sha256: "346bf478c671fb34a45f11a00252ea24c260de433badb8953b2b3f59de6b3ec0",
    bytes: 13803,
    path: "packages/yangaeronautics/tcm-study-lead/1.0.0/agent.werden-agent.zip",
  },
  {
    kind: "agent",
    id: "community/yangaeronautics/werden-evidence-review",
    version: "1.0.0",
    name: "证据审阅员",
    description: "公开证据审阅",
    license: "MIT",
    publisher: "Werden Science Community",
    sha256: "db53ed0e29165379155b63d1d19def4c1b85493a591ea3c80dc51a7add05966b",
    bytes: 1454,
    path: "packages/yangaeronautics/werden-evidence-review/1.0.0/agent.werden-agent.zip",
  },
  {
    kind: "skill",
    id: "community/yangaeronautics/public-evidence-check",
    version: "1.0.0",
    name: "public-evidence-check",
    description: "仅依据用户提供的公开证据，逐条核对主张与出处，标注支持、矛盾或无法确认。",
    license: "MIT",
    publisher: "Werden Science Community",
    sha256: "abca5a1cc8fc1900602dffc25d6e1f0f3d7141664fda6f1da45f3a63fd59256e",
    bytes: 1264,
    path: "packages/yangaeronautics/public-evidence-check/1.0.0/skill.werden-skill.zip",
  },
]

const WORKSHOP_PREVIEW: WorkshopPackPreview = {
  meta: {
    id: "materials-dft-pack",
    name: "材料计算 DFT 入门包",
    version: "0.1.0",
    author: "本地创作者",
    license: "MIT",
    summary: "VASP 输入模板与收敛检查 CLI，带一名只读审计员。",
  },
  manifestSha256: "5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d",
  datasets: [{ id: "dft-benchmarks", name: "DFT 基准结构集", containsHumanOrPrivateData: false }],
  agents: [
    { id: "dft-lead", name: "DFT 计算总控", depthHint: "L1", readOnlyAuditor: false, effectiveDefaultPermission: "ask" },
    { id: "dft-auditor", name: "收敛性只读审计员", depthHint: "L2", readOnlyAuditor: true, effectiveDefaultPermission: "restrict" },
  ],
  skills: [{ id: "dft-convergence-check", name: "DFT 收敛检查" }],
}

const SKILL_BODY = `---
name: public-evidence-check
description: 仅依据用户提供的公开证据，逐条核对主张与出处。
---

# 公开证据核对

1. 把用户给的主张拆成可以单独核对的句子。
2. 每句只在用户提供的材料里找出处，标注「支持 / 矛盾 / 无法确认」。
3. 不引用材料以外的来源。`

function delay<T>(value: T, ms = 450): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function agentPreview(item: CommunityItem): AgentImportPreview {
  const members =
    item.id.endsWith("medical-cohort-lead")
      ? [
          { id: "medical-cohort-lead", name: "医学队列研究总控", role: "统筹派活" },
          { id: "medical-ideator", name: "医学 Idea 构想研究员", role: "选题构想" },
          { id: "medical-mvp-pilot", name: "医学 MVP 分层试跑研究员", role: "分层试跑" },
          { id: "medical-experimenter", name: "医学队列正式实验员", role: "正式建模" },
          { id: "medical-auditor", name: "医学科研独立质量审计官", role: "只读审计" },
        ]
      : [{ id: item.id.split("/").at(-1) ?? item.id, name: item.name, role: "审阅" }]
  return {
    kind: "agent",
    manifest: {
      id: item.id,
      name: item.name,
      version: item.version,
      license: item.license,
      description: item.description,
      entryAgentId: members[0]?.id ?? item.id,
      publisher: { id: "yangaeronautics", displayName: item.publisher },
      permissions: { dataScopes: ["当前课题的文献与对象"], write: "ask", network: "deny", subprocess: false, credentials: [] },
      dependencies: { skills: item.id.endsWith("medical-cohort-lead") ? ["medical-epi-stats"] : [], plugins: [], mcp: [] },
    },
    agents: members,
    findings: [],
    canConfirm: true,
    previewToken: `token-${item.id}`,
    conflicts: item.id.endsWith("werden-evidence-review") ? ["werden-evidence-review"] : [],
    sha256: item.sha256,
  }
}

function skillPreview(item: CommunityItem, source: "community" | "upload"): SkillImportPreview {
  return {
    kind: "skill",
    manifest: {
      id: item.id,
      name: item.name,
      version: item.version,
      license: item.license,
      description: item.description,
      publisher: { id: "yangaeronautics", displayName: item.publisher },
    },
    content: SKILL_BODY,
    sha256: item.sha256,
    bytes: item.bytes,
    findings:
      source === "upload"
        ? [{ code: "PRIVATE_PATH", message: "第 9 行出现了本机绝对路径 C:/Users/…，投稿前请删掉。", severity: "warning" }]
        : [],
    canConfirm: true,
    previewToken: `token-${item.id}`,
    ...(source === "upload" ? { archiveBase64: "", filename: "skill.werden-skill.zip" } : {}),
  }
}

export type ResearchMarketDemoScenario = "ready" | "degraded" | "empty" | "failed"

function createDemoClient(scenario: ResearchMarketDemoScenario): ResearchMarketClient {
  const installedSkills = new Set<string>()
  const workshop: WorkshopPack[] =
    scenario === "empty"
      ? []
      : [
          { slug: "materials-dft-pack", valid: true, preview: WORKSHOP_PREVIEW },
          { slug: "half-done-pack", valid: false, error: "pack.json 缺少 license 字段，补齐后才能安装或分享。" },
        ]

  return {
    searchCommunity: ({ query }) => {
      if (scenario === "failed" || scenario === "degraded")
        return delay(null).then(() => Promise.reject(new Error("无法连接 GitHub（请求超时）")))
      if (scenario === "empty") return delay([])
      const q = query.trim().toLowerCase()
      return delay(COMMUNITY.filter((c) => !q || `${c.name} ${c.description} ${c.publisher}`.toLowerCase().includes(q)))
    },
    localSkills: () =>
      delay([
        ...[...installedSkills].map((id) => ({ id, description: "从社区导入" })),
        { id: "lab-figure-style", description: "课题组自用的论文配图规范。" },
      ]),
    hostPlugins: () =>
      delay(
        scenario === "failed"
          ? []
          : [{ id: "dsh-zotero-bridge", name: "Zotero 文献桥", status: "available" as const, hostStatus: "已启用" }],
      ),
    previewCommunity: (item) => {
      const full = COMMUNITY.find((c) => c.id === item.id)
      if (!full) return Promise.reject(new Error(`社区里找不到 ${item.id}`))
      return delay(full.kind === "agent" ? agentPreview(full) : skillPreview(full, "community"))
    },
    confirmAgentImport: ({ previewToken }) => {
      const id = previewToken.replace(/^token-/, "")
      const preview = agentPreview(COMMUNITY.find((c) => c.id === id)!)
      return delay({ entryAgentId: preview.manifest.entryAgentId, agentNames: preview.agents.map((a) => a.name) })
    },
    confirmSkillImport: ({ previewToken }) => {
      const id = previewToken.replace(/^token-/, "")
      const short = id.split("/").at(-1) ?? id
      installedSkills.add(short)
      return delay({ installed: short, version: "1.0.0" })
    },
    downloadCommunity: (item) => {
      const full = COMMUNITY.find((c) => c.id === item.id)
      return delay({ filename: full?.path.split("/").at(-1) ?? "package.zip", mime: "application/zip", base64: "" })
    },
    previewSkillUpload: ({ content, publisherId, version, license }) =>
      delay(
        skillPreview(
          {
            ...COMMUNITY[3]!,
            id: `community/${publisherId}/${/name:\s*(\S+)/.exec(content)?.[1] ?? "my-skill"}`,
            version,
            license,
          },
          "upload",
        ),
      ),
    previewPluginUpload: () =>
      delay({
        manifest: { id: "lab-plugin", name: "课题组插件", version: "0.1.0", license: "MIT", description: "" },
        path: "packages/research-lab/lab-plugin/0.1.0/plugin.werden-plugin.json",
        content: "{}",
        canConfirm: true,
        findings: [],
      }),
    workshopPacks: () => delay(workshop),
    previewWorkshopInstall: ({ slug }) =>
      delay({
        slug,
        preview: WORKSHOP_PREVIEW,
        runtimes: { python: { available: true, version: "3.12.4" }, rscript: { available: false, version: null } },
      }),
    confirmWorkshopInstall: () =>
      delay({ installedAgents: ["dft-lead", "dft-auditor"], installedSkills: ["dft-convergence-check"], installedDatasets: ["dft-benchmarks"] }),
    exportWorkshopPack: ({ slug, createPullRequest }) =>
      delay({
        packId: slug,
        sha256: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
        byteLength: 48_221,
        zipPath: `workshop/.exports/${slug}-0.1.0.zip`,
        communityPath: `packages/research-lab/${slug}/0.1.0/`,
        pr: createPullRequest
          ? { status: "credentials_missing", reason: "未配置 GitHub 令牌，只生成了离线包。" }
          : { status: "not_requested", reason: null },
      }),
  }
}

export function ResearchMarketDemo({
  mode = "all",
  scenario = "ready",
  className,
}: {
  mode?: ResearchMarketMode
  scenario?: ResearchMarketDemoScenario
  className?: string
}) {
  const [override, setOverride] = React.useState<ResearchMarketDemoScenario | null>(null)
  React.useEffect(() => {
    // 画廊里用 ?market-scenario=failed|degraded|empty 预览其他状态。
    const value = new URLSearchParams(window.location.search).get("market-scenario")
    if (value === "failed" || value === "degraded" || value === "empty") setOverride(value)
  }, [])
  const effective = override ?? scenario
  const client = React.useMemo(() => createDemoClient(effective), [effective])
  return (
    <ResearchMarket
      key={effective}
      client={client}
      mode={mode}
      onExitToCreationMode={() => undefined}
      onOpenAgents={() => undefined}
      onDownload={() => undefined}
      className={className}
    />
  )
}
