"use client"

import type { ResearchDetailTab } from "@/registry/blocks/agent-ui/research-workbench/research-types"
import type { ObjectFinderNode } from "@/registry/blocks/agent-ui/research-workbench/research-surface"

export type DemoObjectKind =
  | "survey"
  | "idea"
  | "experiment"
  | "table"
  | "figure"
  | "dataset"
  | "manuscript"

export type DemoObjectId =
  | "survey-whale-1"
  | "survey-fish-1"
  | "survey-work-1"
  | "idea-refine-1"
  | "idea-explore-1"
  | "idea-early-1"
  | "exp-conf-1"
  | "exp-run-1"
  | "exp-repro-1"
  | "exp-plan-1"
  | "tbl-main-1"
  | "tbl-abl-1"
  | "fig-live-1"
  | "fig-skel-1"
  | "ds-clean-1"
  | "ds-leak-1"
  | "ms-clean-1"
  | "ms-blocked-1"

export interface DemoObjectSpec {
  readonly id: DemoObjectId
  readonly kind: DemoObjectKind
  readonly mode: string
  readonly kindLabel: string
  readonly subLabel: string
  readonly title: string
  readonly tabTitle: string
  readonly address: string
}

export const DEMO_OBJECTS: Record<DemoObjectId, DemoObjectSpec> = {
  "survey-whale-1": {
    id: "survey-whale-1",
    kind: "survey",
    mode: "whale",
    kindLabel: "文献调研",
    subLabel: "鲸吞",
    title: "钝化半径对高超声速钝体转捩起始与峰值热流的影响",
    tabTitle: "钝化半径全景",
    address: "werden:survey/survey-whale-1",
  },
  "survey-fish-1": {
    id: "survey-fish-1",
    kind: "survey",
    mode: "fishing",
    kindLabel: "文献调研",
    subLabel: "钓鱼",
    title: "钝化半径 ~12 mm 饱和阈值与横流主导机制",
    tabTitle: "12mm 饱和阈值",
    address: "werden:survey/survey-fish-1",
  },
  "survey-work-1": {
    id: "survey-work-1",
    kind: "survey",
    mode: "working",
    kindLabel: "文献调研",
    subLabel: "进行中",
    title: "展向周期微扰对边界层模态竞争的文献追踪",
    tabTitle: "展向微扰追踪",
    address: "werden:survey/survey-work-1",
  },
  "idea-refine-1": {
    id: "idea-refine-1",
    kind: "idea",
    mode: "refine",
    kindLabel: "科研构想",
    subLabel: "打磨",
    title: "展向非均匀钝化：把峰值热流与转捩起始解耦",
    tabTitle: "展向非均匀钝化",
    address: "werden:idea/idea-refine-1",
  },
  "idea-explore-1": {
    id: "idea-explore-1",
    kind: "idea",
    mode: "explore",
    kindLabel: "科研构想",
    subLabel: "选题",
    title: "高超声速钝体热流与转捩解耦的创新方向",
    tabTitle: "选题母节点",
    address: "werden:idea/idea-explore-1",
  },
  "idea-early-1": {
    id: "idea-early-1",
    kind: "idea",
    mode: "early",
    kindLabel: "科研构想",
    subLabel: "初创",
    title: "壁面局域吹吸流与前缘波纹耦合构想",
    tabTitle: "吹吸流耦合初稿",
    address: "werden:idea/idea-early-1",
  },
  "exp-conf-1": {
    id: "exp-conf-1",
    kind: "experiment",
    mode: "confirmatory",
    kindLabel: "实验",
    subLabel: "验证性",
    title: "等平均半径对照：热流下降来自相位还是半径",
    tabTitle: "等平均半径对照",
    address: "werden:experiment/exp-conf-1",
  },
  "exp-run-1": {
    id: "exp-run-1",
    kind: "experiment",
    mode: "running",
    kindLabel: "实验",
    subLabel: "运行中",
    title: "Ma 6.5 与攻角扫参外推验证（2 进程运行中）",
    tabTitle: "Ma 6.5 实时运行",
    address: "werden:experiment/exp-run-1",
  },
  "exp-repro-1": {
    id: "exp-repro-1",
    kind: "experiment",
    mode: "reproduction",
    kindLabel: "实验",
    subLabel: "复现",
    title: "Chen 2019 风洞 12 mm 饱和阈值复现实验",
    tabTitle: "Chen 2019 复现",
    address: "werden:experiment/exp-repro-1",
  },
  "exp-plan-1": {
    id: "exp-plan-1",
    kind: "experiment",
    mode: "planning",
    kindLabel: "实验",
    subLabel: "方案草稿",
    title: "Ma 5–6.5 攻角扰动敏感性消融方案",
    tabTitle: "攻角敏感性方案",
    address: "werden:experiment/exp-plan-1",
  },
  "tbl-main-1": {
    id: "tbl-main-1",
    kind: "table",
    mode: "main",
    kindLabel: "表格数据",
    subLabel: "主结果表",
    title: "主工况峰值热流与转捩对比表",
    tabTitle: "Tab.1 主工况表",
    address: "werden:table/tbl-main-1",
  },
  "tbl-abl-1": {
    id: "tbl-abl-1",
    kind: "table",
    mode: "ablation",
    kindLabel: "表格数据",
    subLabel: "消融汇总",
    title: "相位幅值与攻角消融结果表",
    tabTitle: "Tab.2 消融汇总",
    address: "werden:table/tbl-abl-1",
  },
  "fig-live-1": {
    id: "fig-live-1",
    kind: "figure",
    mode: "live",
    kindLabel: "科研图表",
    subLabel: "定量主图",
    title: "相位调制对峰值热流的影响",
    tabTitle: "Fig.3 主热流图",
    address: "werden:figure/fig-live-1",
  },
  "fig-skel-1": {
    id: "fig-skel-1",
    kind: "figure",
    mode: "skeleton",
    kindLabel: "科研图表",
    subLabel: "示意骨架",
    title: "攻角与相位消融边界图（待刷新）",
    tabTitle: "Fig.4 消融边界",
    address: "werden:figure/fig-skel-1",
  },
  "ds-clean-1": {
    id: "ds-clean-1",
    kind: "dataset",
    mode: "clean",
    kindLabel: "数据集",
    subLabel: "自采实验",
    title: "钝化展向渐变风洞测热数据集",
    tabTitle: "风洞测热数据集",
    address: "werden:dataset/ds-clean-1",
  },
  "ds-leak-1": {
    id: "ds-leak-1",
    kind: "dataset",
    mode: "leak",
    kindLabel: "数据集",
    subLabel: "切分告警",
    title: "高焓激波风洞热流测点切分（含泄漏检查）",
    tabTitle: "测点切分检查",
    address: "werden:dataset/ds-leak-1",
  },
  "ms-clean-1": {
    id: "ms-clean-1",
    kind: "manuscript",
    mode: "clean",
    kindLabel: "论文手稿",
    subLabel: "期刊论文",
    title: "展向非均匀钝化对峰值热流与转捩起始的解耦",
    tabTitle: "非均匀钝化手稿",
    address: "werden:manuscript/ms-clean-1",
  },
  "ms-blocked-1": {
    id: "ms-blocked-1",
    kind: "manuscript",
    mode: "blocked",
    kindLabel: "论文手稿",
    subLabel: "审计阻断",
    title: "AIAA Journal 投稿前一致性审计草稿",
    tabTitle: "投稿审计草稿",
    address: "werden:manuscript/ms-blocked-1",
  },
}

export function toDetailTab(id: DemoObjectId): ResearchDetailTab {
  const spec = DEMO_OBJECTS[id]
  return {
    id: spec.id,
    kind: "reading-demo",
    title: spec.tabTitle,
    address: spec.address,
  }
}

export function buildFinderRoots(openIds: readonly string[]): readonly ObjectFinderNode[] {
  const leaf = (id: DemoObjectId): ObjectFinderNode => {
    const spec = DEMO_OBJECTS[id]
    return {
      id: spec.id,
      label: spec.title,
      isOpen: openIds.includes(spec.id),
    }
  }
  return [
    {
      id: "kind:survey",
      label: "文献调研",
      meta: "3",
      children: [
        { id: "sub:survey:whale", label: "鲸吞 · 全景", meta: "1", children: [leaf("survey-whale-1")] },
        { id: "sub:survey:fish", label: "钓鱼 · 专题", meta: "1", children: [leaf("survey-fish-1")] },
        { id: "sub:survey:work", label: "进行中 · 草稿", meta: "1", children: [leaf("survey-work-1")] },
      ],
    },
    {
      id: "kind:idea",
      label: "科研构想",
      meta: "3",
      children: [
        { id: "sub:idea:refine", label: "打磨 · 子构想", meta: "1", children: [leaf("idea-refine-1")] },
        { id: "sub:idea:explore", label: "选题 · 母节点", meta: "1", children: [leaf("idea-explore-1")] },
        { id: "sub:idea:early", label: "初创 · 刚起步", meta: "1", children: [leaf("idea-early-1")] },
      ],
    },
    {
      id: "kind:experiment",
      label: "实验",
      meta: "4",
      children: [
        { id: "sub:exp:conf", label: "验证性", meta: "1", children: [leaf("exp-conf-1")] },
        { id: "sub:exp:run", label: "运行中 · 实时监控", meta: "1", children: [leaf("exp-run-1")] },
        { id: "sub:exp:repro", label: "复现", meta: "1", children: [leaf("exp-repro-1")] },
        { id: "sub:exp:plan", label: "方案草稿", meta: "1", children: [leaf("exp-plan-1")] },
      ],
    },
    {
      id: "kind:table",
      label: "表格数据",
      meta: "2",
      children: [
        { id: "sub:tbl:main", label: "主结果表", meta: "1", children: [leaf("tbl-main-1")] },
        { id: "sub:tbl:abl", label: "消融汇总", meta: "1", children: [leaf("tbl-abl-1")] },
      ],
    },
    {
      id: "kind:figure",
      label: "科研图表",
      meta: "2",
      children: [
        { id: "sub:fig:live", label: "定量主图", meta: "1", children: [leaf("fig-live-1")] },
        { id: "sub:fig:skel", label: "示意骨架", meta: "1", children: [leaf("fig-skel-1")] },
      ],
    },
    {
      id: "kind:dataset",
      label: "数据集",
      meta: "2",
      children: [
        { id: "sub:ds:clean", label: "自采实验", meta: "1", children: [leaf("ds-clean-1")] },
        { id: "sub:ds:leak", label: "切分告警", meta: "1", children: [leaf("ds-leak-1")] },
      ],
    },
    {
      id: "kind:manuscript",
      label: "论文手稿",
      meta: "2",
      children: [
        { id: "sub:ms:clean", label: "期刊论文", meta: "1", children: [leaf("ms-clean-1")] },
        { id: "sub:ms:blocked", label: "审计阻断", meta: "1", children: [leaf("ms-blocked-1")] },
      ],
    },
  ]
}
