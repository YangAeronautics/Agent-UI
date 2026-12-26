"use client"

/**
 * 科研市场画廊演示：用内存假后端实现 `ResearchMarketClient`。
 * 货架数据改写自 Werden-Science `scripts/market-template/catalog.json`（医学老年队列包、中医临床包），
 * 文案有缩写，成员层级与哈希为演示值。
 */

import * as React from "react"

import {
  ResearchMarket,
  type MarketCatalog,
  type MarketPack,
  type MarketPackPreview,
  type ResearchMarketClient,
  type ResearchMarketMode,
} from "@/registry/blocks/agent-ui/research-workbench/research-market"

const MEDICAL_PACK: MarketPack = {
  packId: "medical-aging-pack",
  name: "医学老年公共队列科研旗舰包",
  version: "1.1.0",
  author: "Werden Science",
  license: "MIT",
  category: "医学·公共卫生",
  summary:
    "7 大老年公共队列字典与控制 CLI、L1 总控加 4 名专职成员（构想 / 试跑 / 建模 / 只读审计），以及医学专图、统计、审计与 STROBE 写作技能。",
  tags: ["medical", "cohort", "epidemiology", "strobe"],
  manifestSha256: "3e76c51779768dc1eab8c9b6478ab207aef52a28faa73ba5fbef24dc2e7f894d",
  datasets: [
    {
      id: "medical-aging-cohorts",
      name: "全球七大老年公共健康追踪队列知识与控制库",
      category: "医学·公共卫生",
      sizeLabel: "字典包 <5MB",
      license: "MIT / 各队列 DUA",
      containsHumanOrPrivateData: true,
      summary:
        "覆盖 CHARLS、HRS、ELSA、SHARE、KLoSA、LASI、MHAS 七大纵向老年队列的五层变量字典、标准疾病表型配方、跨国可比矩阵与隐私安全控制 CLI。",
      fileCount: 8,
      cliCount: 1,
    },
  ],
  agents: [
    { id: "medical-cohort-lead", name: "医学队列研究总控", role: "统筹派活", depthHint: "L1", readOnlyAuditor: false },
    { id: "medical-ideator", name: "医学 Idea 构想研究员", role: "选题构想", depthHint: "L2", readOnlyAuditor: false },
    { id: "medical-mvp-pilot", name: "医学 MVP 分层试跑研究员", role: "分层试跑", depthHint: "L2", readOnlyAuditor: false },
    { id: "medical-experimenter", name: "医学队列正式实验员", role: "正式建模", depthHint: "L2", readOnlyAuditor: false },
    { id: "medical-auditor", name: "医学科研独立质量审计官", role: "只读审计", depthHint: "L2", readOnlyAuditor: true },
  ],
  skills: [
    { id: "medical-cohort-plotting", name: "medical-cohort-plotting", description: "Table 1、跨波次时间轴、STROBE 纳排流程图与 HR 森林图，图表源数据绑定冻结实验结果。" },
    { id: "medical-epi-stats", name: "medical-epi-stats", description: "SAP 冻结校验、cloglog / Cox 主模型、绝对风险差含 95%CI、竞争风险敏感性分析与跨队列合并。" },
    { id: "medical-independent-audit", name: "medical-independent-audit", description: "7 项致命错误码硬核查，独立重算并核对表图与正文数字。" },
    { id: "medical-strobe-manuscript", name: "medical-strobe-manuscript", description: "IMRaD 成文与 22 项 STROBE 核对表，导出八分册投稿包。" },
  ],
}

const TCM_PACK: MarketPack = {
  packId: "tcm-clinical-pack",
  name: "中医临床辨证队列科研样板包",
  version: "1.0.0",
  author: "Werden Science",
  license: "MIT",
  category: "中医学·临床评价",
  summary: "标准证候与四诊字段字典、小样本自动脱敏统计 CLI，以及 1 队长 + 1 统计员 + 1 独立只读审计员的研究团队。",
  tags: ["tcm", "syndrome", "cohort"],
  manifestSha256: "8a1f0c2e44b9d7a35e6f1b0c9d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e",
  datasets: [
    {
      id: "tcm-syndrome-cohort",
      name: "中医临床辨证队列标准证候与四诊字段库",
      category: "中医学·临床评价",
      sizeLabel: "字段字典包 <2MB",
      license: "MIT / 机构伦理协议",
      containsHumanOrPrivateData: true,
      summary: "标准化中医证候分类、四诊字段字典、缺失与未辨证编码规范，以及 0<n<5 自动脱敏统计的纯 Python CLI。",
      fileCount: 4,
      cliCount: 1,
    },
  ],
  agents: [
    { id: "tcm-study-lead", name: "中医辨证队列研究总控", role: "统筹派活", depthHint: "L1", readOnlyAuditor: false },
    { id: "tcm-experimenter", name: "中医辨证疗效统计员", role: "疗效统计", depthHint: "L2", readOnlyAuditor: false },
    { id: "tcm-auditor", name: "中医证候统计独立审计官", role: "只读审计", depthHint: "L2", readOnlyAuditor: true },
  ],
  skills: [
    { id: "tcm-syndrome-stats", name: "tcm-syndrome-stats", description: "证候分组与疗效统计（小样本自动脱敏、率与均值差含 95%CI）及独立复算审计。" },
  ],
}

const WORKSHOP_PREVIEW: MarketPackPreview = {
  meta: {
    id: "materials-dft-pack",
    name: "材料计算 DFT 入门包",
    version: "0.1.0",
    author: "本地创作者",
    license: "MIT",
    category: "材料·计算",
    summary: "VASP 输入模板与收敛检查 CLI，带一名只读审计员。",
  },
  manifestSha256: "5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d",
  datasets: [],
  agents: [
    { id: "dft-lead", name: "DFT 计算总控", role: "统筹", depthHint: "L1", readOnlyAuditor: false, effectiveDefaultPermission: "ask", skills: [] },
    { id: "dft-auditor", name: "收敛性只读审计员", role: "审计", depthHint: "L2", readOnlyAuditor: true, effectiveDefaultPermission: "restrict", skills: [] },
  ],
  skills: [{ id: "dft-convergence-check", name: "dft-convergence-check", description: "检查 k 点与截断能收敛。" }],
}

const README = `# 全球七大老年公共健康追踪队列知识与控制库

覆盖 **CHARLS、HRS、ELSA、SHARE、KLoSA、LASI、MHAS**。本包只分发变量字典与控制 CLI，原始微数据需研究者按各队列 DUA 申请后本地只读绑定。

| 层级 | 内容 |
| --- | --- |
| L1 | 人口学与波次 |
| L2 | 慢病与功能 |
| L3 | 认知与心理 |

> 单元格 n<5 的结果会被 CLI 自动隐藏。`

const CLI_USAGE = `## 安装

\`\`\`bash
python cli/aging_cohort_cli.py --help
# 按字段名搜索，核验变量真实存在
python cli/aging_cohort_cli.py search --cohort CHARLS --field adl
\`\`\``

function delay<T>(value: T, ms = 450): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function toPreview(pack: MarketPack): MarketPackPreview {
  return {
    meta: {
      id: pack.packId,
      name: pack.name,
      version: pack.version,
      author: pack.author,
      license: pack.license,
      category: pack.category,
      summary: pack.summary,
    },
    manifestSha256: pack.manifestSha256,
    datasets: pack.datasets,
    agents: pack.agents.map((a) => ({
      ...a,
      effectiveDefaultPermission: a.readOnlyAuditor ? "restrict" : "ask",
      skills: [],
    })),
    skills: pack.skills,
  }
}

export type ResearchMarketDemoScenario = "ready" | "degraded" | "empty" | "failed"

function createDemoClient(scenario: ResearchMarketDemoScenario): ResearchMarketClient {
  const installed = { datasets: [] as string[], agents: [] as string[], skills: [] as string[] }
  const packs = scenario === "empty" ? [] : [MEDICAL_PACK, TCM_PACK]
  const findPack = (id: string) => packs.find((p) => p.packId === id)

  return {
    catalog: ({ repo }) => {
      if (scenario === "failed") return delay(null).then(() => Promise.reject(new Error("无法连接 GitHub（请求超时）")))
      const catalog: MarketCatalog = {
        repo,
        packs,
        installedDatasets: [],
        installedState: { datasets: [...installed.datasets], agents: [...installed.agents], skills: [...installed.skills] },
        workshopPacks:
          scenario === "empty"
            ? []
            : [
                { slug: "materials-dft-pack", valid: true, preview: WORKSHOP_PREVIEW },
                { slug: "half-done-pack", valid: false, error: "pack.json 缺少 license 字段，补齐后才能装载或导出。" },
              ],
        degraded: scenario === "degraded",
        reason: scenario === "degraded" ? "GitHub 市场仓库暂时无法访问，当前显示的是上次缓存的目录。" : null,
      }
      return delay(catalog)
    },
    itemDetail: ({ source, id, datasetId }) =>
      delay({
        id: datasetId ?? id,
        packId: id,
        source,
        summary: "演示数据：README 与 CLI 说明来自包内 Markdown。",
        readme: README,
        cliUsage: CLI_USAGE,
        files: [
          { path: "README.md", sizeBytes: 4_812, role: "doc" },
          { path: "cli/aging_cohort_cli.py", sizeBytes: 18_440, role: "cli" },
          { path: "files/cohorts_manifest.yaml", sizeBytes: 6_201, role: "data" },
          { path: "files/harmonization_matrix.csv", sizeBytes: 42_918, role: "data" },
        ],
      }),
    previewInstall: ({ source, packId, repo }) => {
      const preview = source === "workshop" ? WORKSHOP_PREVIEW : findPack(packId) && toPreview(findPack(packId)!)
      if (!preview) return Promise.reject(new Error(`找不到资产包 ${packId}`))
      return delay({
        source,
        packId,
        repo,
        preview,
        runtimes: {
          python: { available: true, version: "3.12.4" },
          rscript: { available: false, version: null },
        },
      })
    },
    confirmInstall: ({ packId, source }) => {
      const preview = source === "workshop" ? WORKSHOP_PREVIEW : toPreview(findPack(packId)!)
      installed.agents.push(...preview.agents.map((a) => a.id))
      installed.skills.push(...preview.skills.map((s) => s.id))
      installed.datasets.push(...preview.datasets.map((d) => d.id))
      return delay({
        packId,
        installedAgents: preview.agents.map((a) => a.id),
        installedSkills: preview.skills.map((s) => s.id),
        installedDatasets: preview.datasets.map((d) => d.id),
      })
    },
    attachDataset: ({ datasetId }) => {
      installed.datasets.push(datasetId)
      return delay({
        objectId: `dataset-${datasetId}`,
        title: datasetId,
        datasetPath: `objects/dataset-${datasetId}/`,
      })
    },
    exportPack: ({ packId, createGithubPr }) =>
      delay({
        packId,
        sha256: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
        byteLength: 48_221,
        zipPath: `workshop/.exports/${packId}-0.1.0.zip`,
        catalogEntryPath: `catalog/${packId}.json`,
        pr: createGithubPr
          ? { status: "credentials_missing", degraded: true, reason: "未配置 GitHub 令牌，已只生成离线包。配好令牌后可再次投稿。" }
          : { status: "not_requested", degraded: false, reason: null },
      }),
  }
}

export function ResearchMarketDemo({
  mode = "all",
  scenario = "ready",
  withTopic = true,
  className,
}: {
  mode?: ResearchMarketMode
  scenario?: ResearchMarketDemoScenario
  withTopic?: boolean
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
      client={client}
      mode={mode}
      {...(withTopic ? { activeTopicId: "topic-aging-adl", activeTopicTitle: "老年人 ADL 失能与睡眠时长" } : {})}
      onExitToCreationMode={() => undefined}
      onUsePack={() => undefined}
      className={className}
    />
  )
}
