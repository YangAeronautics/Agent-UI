"use client"

import * as React from "react"
import {
  AlertCircleIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  DownloadIcon,
  HistoryIcon,
  RefreshCwIcon,
} from "lucide-react"

import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  ComparisonMatrix,
  ProportionBar,
} from "@/registry/blocks/agent-ui/research-workbench/research-surface"
import type { DemoObjectId, DemoObjectSpec } from "./reading-demo-catalog"
import { MiniAblationChart, MiniHeatChart } from "./reading-demo-experiment"

function CheckRow({
  label,
  value,
  failed = false,
  action,
}: {
  label: string
  value: string
  failed?: boolean
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
      <span className="inline-flex min-w-0 items-center gap-2 text-foreground">
        {failed ? (
          <AlertCircleIcon className="size-3.5 shrink-0 text-destructive" aria-hidden />
        ) : (
          <CheckCircle2Icon className="size-3.5 shrink-0 text-foreground/75" aria-hidden />
        )}
        <span className="truncate">{label}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5">
        <span
          className={
            failed
              ? "font-mono font-medium whitespace-nowrap text-destructive tabular-nums"
              : "font-mono whitespace-nowrap text-muted-foreground tabular-nums"
          }
        >
          {value}
        </span>
        {action}
      </span>
    </div>
  )
}

function MetaRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: React.ReactNode
  mono?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span
        className={
          mono
            ? "min-w-0 truncate rounded-sm bg-muted px-1.5 py-0.5 font-mono text-foreground tabular-nums"
            : "min-w-0 truncate text-right font-medium text-foreground tabular-nums"
        }
      >
        {value}
      </span>
    </div>
  )
}

export function DeliverableObjectDemoContent({
  spec,
  tab,
  onOpenObject,
  onAsk,
}: {
  spec: DemoObjectSpec
  tab: string
  onOpenObject: (id: DemoObjectId, opts?: { newTab?: boolean }) => void
  onAsk: (refLabel: string, prompt?: string) => void
}) {
  /* ------------------------------ 1. 表格数据 ------------------------------ */
  if (spec.kind === "table") {
    const stale = spec.mode === "ablation"
    if (tab === "lineage") {
      return (
        <div className="flex min-w-0 flex-col gap-5">
          <section className="flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b pb-2 text-xs">
              <span className="font-medium text-muted-foreground">生成溯源</span>
              <span className="font-mono text-muted-foreground">v2</span>
            </div>
            <div className="flex flex-col divide-y">
              <MetaRow
                label="来源实验"
                value={
                  <Button type="button" variant="ghost" size="xs" onClick={() => onOpenObject("exp-conf-1")}>
                    等平均半径对照
                    <ArrowUpRightIcon aria-hidden />
                  </Button>
                }
              />
              <MetaRow label="聚合运行" value={stale ? "RUN-01 · RUN-11*" : "RUN-01 · RUN-02 · RUN-06"} mono />
              <MetaRow label="聚合脚本" value={stale ? "agg_abl.py @ 4c8e…02" : "agg_main.py @ 9a4c…11"} mono />
              <MetaRow label="输入指纹" value="sha256:e5f0…3a" mono />
            </div>
          </section>

          <section className="flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b pb-2 text-xs">
              <span className="font-medium text-muted-foreground">下游引用对象</span>
              <span className="font-mono text-muted-foreground tabular-nums">2</span>
            </div>
            <div className="flex flex-col divide-y text-xs">
              <div className="flex items-center justify-between gap-2 py-2.5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium text-foreground">
                    {stale ? "Fig.4 · 攻角与相位消融边界图" : "Fig.3 · 相位调制对峰值热流的影响"}
                  </span>
                  <span className={stale ? "text-destructive" : "text-muted-foreground"}>
                    {stale ? "依赖待刷新 · 同步过期" : "已对齐最新表快照"}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onOpenObject(stale ? "fig-skel-1" : "fig-live-1", { newTab: true })}
                >
                  打开
                  <ArrowUpRightIcon aria-hidden />
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium text-foreground">论文手稿 · Results §3</span>
                  <span className={stale ? "text-destructive" : "text-muted-foreground"}>
                    {stale ? "触发投稿一致性阻断" : "已生成 LaTeX 三线表绑定"}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onOpenObject(stale ? "ms-blocked-1" : "ms-clean-1", { newTab: true })}
                >
                  打开
                  <ArrowUpRightIcon aria-hidden />
                </Button>
              </div>
            </div>
          </section>
        </div>
      )
    }

    return (
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-muted-foreground">
              {stale ? "Tab.2" : "Tab.1"}
            </span>
            <span className="truncate font-medium text-foreground">
              {stale ? "攻角消融汇总" : "主工况热流与转捩对照"}
            </span>
          </div>
          <Button type="button" variant="ghost" size="xs" onClick={() => onOpenObject("exp-conf-1")}>
            来源实验
            <ArrowUpRightIcon aria-hidden />
          </Button>
        </div>

        {stale ? (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-destructive">
              <AlertCircleIcon className="size-3.5 shrink-0" aria-hidden />
              <span>上游运行 RUN-11 已重跑，当前汇总值过期</span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onAsk("Tab.2 · 重跑聚合刷新", "重跑 agg_abl.py 同步 RUN-11 最新结果并刷新 Tab.2。")}
            >
              <RefreshCwIcon aria-hidden />
              刷新
            </Button>
          </div>
        ) : null}

        <div className="grid grid-cols-3 divide-x border-y text-xs">
          <div className="flex flex-col gap-0.5 py-2.5 pr-3">
            <span className="text-muted-foreground">维度</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {stale ? "3 × 4" : "3 × 5"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 px-3 py-2.5">
            <span className="text-muted-foreground">检验口径</span>
            <span className="truncate font-semibold text-foreground">配对 t · 95% CI</span>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5 pl-3">
            <span className="text-muted-foreground">指纹</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">e5f0…3a</span>
          </div>
        </div>

        <ComparisonMatrix
          embedded
          rowHeaderLabel={stale ? "攻角" : "工况组"}
          columns={
            stale
              ? [
                  { key: "amp", label: "幅值 A" },
                  { key: "delta", label: "q̇_max 降幅" },
                  { key: "note", label: "状态" },
                ]
              : [
                  { key: "seeds", label: "种子" },
                  { key: "qmax", label: "q̇_max" },
                  { key: "delta", label: "降幅" },
                  { key: "xtr", label: "Δx_tr" },
                ]
          }
          rows={
            stale
              ? [
                  {
                    id: "a0",
                    label: "α = 0°",
                    values: {
                      amp: { text: "0.4", status: "reported", nowrap: true },
                      delta: { text: "−15.2%", status: "reported", nowrap: true },
                      note: { text: "最优区", status: "reported", nowrap: true },
                    },
                  },
                  {
                    id: "a4",
                    label: "α = 4°",
                    values: {
                      amp: { text: "0.4", status: "reported", nowrap: true },
                      delta: { text: "−7.1%", status: "reported", nowrap: true },
                      note: { text: "收益衰减", status: "reported", nowrap: true },
                    },
                  },
                  {
                    id: "a6",
                    label: "α = 6°",
                    values: {
                      amp: { text: "0.4", status: "reported", nowrap: true },
                      delta: { text: "−2.3%", status: "pending", nowrap: true },
                      note: { text: "待刷新", status: "pending", nowrap: true },
                    },
                  },
                ]
              : [
                  {
                    id: "u",
                    label: "均匀对照 R̄=9",
                    values: {
                      seeds: { text: "5", status: "reported", nowrap: true },
                      qmax: { text: "4.17 ± 0.04", status: "reported", nowrap: true },
                      delta: { text: "−3.5%", status: "reported", nowrap: true },
                      xtr: { text: "+4.1%", status: "reported", nowrap: true },
                    },
                  },
                  {
                    id: "p",
                    label: "展向渐变 A=0.4",
                    values: {
                      seeds: { text: "5", status: "reported", nowrap: true },
                      qmax: { text: "3.53 ± 0.03", status: "reported", nowrap: true },
                      delta: { text: "−15.2%", status: "reported", nowrap: true },
                      xtr: { text: "+18.4%", status: "reported", nowrap: true },
                    },
                  },
                  {
                    id: "wt",
                    label: "风洞 A2 校核",
                    values: {
                      seeds: { text: "3", status: "reported", nowrap: true },
                      qmax: { text: "3.59 ± 0.05", status: "reported", nowrap: true },
                      delta: { text: "−13.8%", status: "reported", nowrap: true },
                      xtr: { text: "+16.2%", status: "reported", nowrap: true },
                    },
                  },
                ]
          }
        />

        <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs">
          <span className="truncate font-mono text-muted-foreground">
            {stale ? "agg_abl.py · 12-08" : "agg_main.py · p = 0.004"}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                onAsk(`表格 ${stale ? "Tab.2" : "Tab.1"}`, `基于 ${stale ? "Tab.2" : "Tab.1"} 派生一张发表级科研图表对象。`)
              }
            >
              派生图表
            </Button>
            <Button
              type="button"
              size="xs"
              onClick={() =>
                onAsk(`表格 ${stale ? "Tab.2" : "Tab.1"}`, `将 ${stale ? "Tab.2" : "Tab.1"} 以 LaTeX 三线表插入论文手稿。`)
              }
            >
              插入手稿
            </Button>
          </div>
        </div>
      </div>
    )
  }

  /* ------------------------------ 2. 科研图表 ------------------------------ */
  if (spec.kind === "figure") {
    const stale = spec.mode === "skeleton"
    if (tab === "spec") {
      return (
        <div className="flex min-w-0 flex-col gap-5">
          <section className="flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b pb-2 text-xs">
              <span className="font-medium text-muted-foreground">出版规格与数据源</span>
              <span className="font-mono text-muted-foreground">werden_plot</span>
            </div>
            <div className="flex flex-col divide-y">
              <MetaRow label="期刊预设" value="AIAA J. · 双栏 183 × 90 mm" />
              <MetaRow label="色板审计" value="OKLab Wong-CVD" mono />
              <MetaRow label="绘图脚本" value={stale ? "plot_fig4.py" : "plot_fig3.py"} mono />
              <MetaRow
                label="上游表格"
                value={
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => onOpenObject(stale ? "tbl-abl-1" : "tbl-main-1", { newTab: true })}
                  >
                    {stale ? "Tab.2 消融汇总" : "Tab.1 主工况表"}
                    <ArrowUpRightIcon aria-hidden />
                  </Button>
                }
              />
              <MetaRow
                label="来源实验"
                value={
                  <Button type="button" variant="ghost" size="xs" onClick={() => onOpenObject("exp-conf-1")}>
                    等平均半径对照
                    <ArrowUpRightIcon aria-hidden />
                  </Button>
                }
              />
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5 border-b pb-2 text-xs font-medium text-muted-foreground">
              <HistoryIcon className="size-3.5" aria-hidden />
              <span>版本历史</span>
            </div>
            <div className="flex flex-col gap-3 text-xs">
              {[
                {
                  ver: "v2",
                  note: stale ? "待按 RUN-11 重绘" : "微调 90° 峰值标注与双栏字号",
                  author: "小准 · 绘图分身",
                  time: "2 小时前",
                  latest: true,
                },
                {
                  ver: "v1",
                  note: "首次由脚本生成矢量初稿",
                  author: "plot_fig3.py",
                  time: "昨天",
                  latest: false,
                },
              ].map((item, idx) => (
                <div key={item.ver} className="relative flex items-start justify-between gap-2 pl-4">
                  <span
                    aria-hidden
                    className={
                      item.latest
                        ? "absolute top-1 left-0 size-2 rounded-full bg-foreground"
                        : "absolute top-1 left-0 size-2 rounded-full bg-muted-foreground/40"
                    }
                  />
                  {idx === 0 ? (
                    <span
                      aria-hidden
                      className="absolute top-3.5 -bottom-3.5 left-1 w-px bg-border"
                    />
                  ) : null}
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate">
                      <span className="font-mono font-semibold text-foreground">{item.ver}</span>
                      <span className="mx-1 text-muted-foreground">·</span>
                      <span className={item.latest ? "text-foreground" : "text-muted-foreground"}>
                        {item.note}
                      </span>
                    </span>
                    <span className="text-muted-foreground">{item.author}</span>
                  </div>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{item.time}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )
    }

    return (
      <div className="flex min-w-0 flex-col gap-4">
        {/* 唯一需要视觉托底的区域：矢量图预览舞台 */}
        <div className="flex flex-col gap-2 rounded-lg bg-muted/35 p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="rounded-sm bg-card px-1.5 py-0.5 font-mono text-muted-foreground">
              {stale ? "Fig.4" : "Fig.3"}
            </span>
            <span className="text-muted-foreground">
              {stale ? "攻角消融边界 · 骨架态" : "等平均半径 vs 相位调制"}
            </span>
          </div>
          {stale ? <MiniAblationChart /> : <MiniHeatChart />}
        </div>

        <div className="grid grid-cols-3 divide-x border-y text-xs">
          <div className="flex flex-col gap-0.5 py-2.5 pr-3">
            <span className="text-muted-foreground">画幅</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">183×90 mm</span>
          </div>
          <div className="flex flex-col gap-0.5 px-3 py-2.5">
            <span className="text-muted-foreground">矢量格式</span>
            <span className="font-mono font-semibold text-foreground">SVG · 600dpi</span>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5 pl-3">
            <span className="text-muted-foreground">出版预检</span>
            <span
              className={
                stale
                  ? "font-semibold text-destructive tabular-nums"
                  : "font-semibold text-foreground tabular-nums"
              }
            >
              {stale ? "1 项过期" : "4 / 4 通过"}
            </span>
          </div>
        </div>

        <div className="flex flex-col divide-y">
          <CheckRow label="色盲安全（OKLab / CVD）" value="通过" />
          <CheckRow label="期刊字号与线宽（7–8 pt）" value="通过" />
          <CheckRow label="坐标单位与误差棒标注" value="通过" />
          <CheckRow
            label="上游数据源新鲜度"
            value={stale ? "RUN-11 已更新" : "Tab.1 · v2"}
            failed={stale}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 border-t pt-3">
          {stale ? (
            <Button
              type="button"
              size="xs"
              onClick={() => onAsk("Fig.4 · 重绘同步", "基于最新 RUN-11 与 Tab.2 重绘 Fig.4 并通过 wp.preflight()。")}
            >
              <RefreshCwIcon aria-hidden />
              重绘同步
            </Button>
          ) : (
            <Button
              type="button"
              size="xs"
              onClick={() => onAsk("Fig.3 · 导出 SVG", "导出 Fig.3 出版级 SVG 与 PDF，保持可编辑矢量图层。")}
            >
              <DownloadIcon aria-hidden />
              导出 SVG
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onAsk(`${stale ? "Fig.4" : "Fig.3"} · Tavotto 精修`, `在 Tavotto 画布中打开 ${stale ? "Fig.4" : "Fig.3"} 进行标注微调。`)}
          >
            Tavotto 精修
          </Button>
        </div>
      </div>
    )
  }

  /* ------------------------------ 3. 数据集 ------------------------------ */
  if (spec.kind === "dataset") {
    const leak = spec.mode === "leak"
    if (tab === "schema") {
      return (
        <ComparisonMatrix
          embedded
          title="字段模式"
          subtitle="12 字段 · 展示核心 6 列"
          rowHeaderLabel="字段"
          columns={[
            { key: "type", label: "类型" },
            { key: "range", label: "范围 / 单位" },
            { key: "nulls", label: "缺失" },
          ]}
          rows={[
            {
              id: "f1",
              label: "run_id",
              values: {
                type: { text: "string", status: "reported", nowrap: true },
                range: { text: "分组主键", status: "reported", nowrap: true },
                nulls: { text: "0%", status: "reported", nowrap: true },
              },
            },
            {
              id: "f2",
              label: "ma_inf",
              values: {
                type: { text: "float32", status: "reported", nowrap: true },
                range: { text: "5.0 – 8.0", status: "reported", nowrap: true },
                nulls: { text: "0%", status: "reported", nowrap: true },
              },
            },
            {
              id: "f3",
              label: "r_avg_mm",
              values: {
                type: { text: "float32", status: "reported", nowrap: true },
                range: { text: "5.0 – 15.0 mm", status: "reported", nowrap: true },
                nulls: { text: "0%", status: "reported", nowrap: true },
              },
            },
            {
              id: "f4",
              label: "amp_a",
              values: {
                type: { text: "float32", status: "reported", nowrap: true },
                range: { text: "0.0 – 0.8", status: "reported", nowrap: true },
                nulls: { text: "0%", status: "reported", nowrap: true },
              },
            },
            {
              id: "f5",
              label: "q_max_mw",
              values: {
                type: { text: "float32", status: "reported", nowrap: true },
                range: { text: "2.8 – 4.6 MW/m²", status: "reported", nowrap: true },
                nulls: { text: "0%", status: "reported", nowrap: true },
              },
            },
            {
              id: "f6",
              label: "x_tr_ratio",
              values: {
                type: { text: "float32", status: "reported", nowrap: true },
                range: { text: "0.31 – 0.78 L", status: "reported", nowrap: true },
                nulls: { text: "0%", status: "reported", nowrap: true },
              },
            },
          ]}
        />
      )
    }

    return (
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="font-semibold text-foreground">分组切分</span>
              <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-muted-foreground">
                group_by: run_id
              </span>
            </div>
            <Badge variant={leak ? "destructive" : "secondary"}>{leak ? "切分泄漏" : "零泄漏"}</Badge>
          </div>

          <ProportionBar
            label="防泄漏分组切分"
            segments={[
              { id: "tr", label: "训练 70%", count: 239, tone: "primary" },
              { id: "va", label: "验证 15%", count: 52, tone: "secondary" },
              { id: "te", label: "测试 15%", count: 51, tone: leak ? "destructive" : "muted" },
            ]}
          />

          {leak ? (
            <p className="text-xs font-medium text-destructive">
              测试集 0705-B 与训练集共享 12 条同批次工况记录，已阻断用于最终指标评估。
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-3 divide-x border-y text-xs">
          <div className="flex flex-col gap-0.5 py-2.5 pr-3">
            <span className="text-muted-foreground">有效行数</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">342</span>
          </div>
          <div className="flex flex-col gap-0.5 px-3 py-2.5">
            <span className="text-muted-foreground">字段数</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">12</span>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5 pl-3">
            <span className="text-muted-foreground">跨集重叠</span>
            <span
              className={
                leak
                  ? "font-mono font-semibold text-destructive tabular-nums"
                  : "font-mono font-semibold text-foreground tabular-nums"
              }
            >
              {leak ? "12 行" : "0"}
            </span>
          </div>
        </div>

        <div className="flex flex-col divide-y">
          <CheckRow label="主键唯一性（run_id + 测点）" value="100%" />
          <CheckRow label="缺失值比例" value="0.0%" />
          <CheckRow
            label="分组防泄漏审计"
            value={leak ? "12 行重叠" : "通过"}
            failed={leak}
          />
          <MetaRow label="内容摘要指纹" value="sha 7d2e…8b" mono />
        </div>

        <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs">
          <span className="truncate text-muted-foreground">只读摘要对象 · 禁止原地覆盖</span>
          {leak ? (
            <Button
              type="button"
              size="xs"
              onClick={() => onAsk("数据集 · 回滚切分", "回滚至 v2 分组切分并重新运行跨集重叠检查。")}
            >
              回滚至 v2 切分
            </Button>
          ) : (
            <Button type="button" variant="outline" size="xs" onClick={() => onOpenObject("exp-conf-1")}>
              来源实验
              <ArrowUpRightIcon aria-hidden />
            </Button>
          )}
        </div>
      </div>
    )
  }

  /* ------------------------------ 4. 论文手稿 ------------------------------ */
  const blocked = spec.mode === "blocked"

  if (tab === "bindings") {
    const bindings: readonly {
      id: DemoObjectId
      code: string
      title: string
      section: string
      stale?: boolean
    }[] = [
      { id: "tbl-main-1", code: "Tab.1", title: "主工况峰值热流与转捩对比表", section: "§3.1" },
      { id: "fig-live-1", code: "Fig.3", title: "相位调制对峰值热流的影响", section: "§3.1" },
      { id: "tbl-abl-1", code: "Tab.2", title: "相位幅值与攻角消融结果表", section: "§3.2", stale: blocked },
      { id: "fig-skel-1", code: "Fig.4", title: "攻角与相位消融边界图", section: "§3.2", stale: blocked },
    ]
    return (
      <section className="flex min-w-0 flex-col text-xs">
        <div className="flex items-center justify-between gap-2 border-b pb-2">
          <span className="font-medium text-muted-foreground">已绑定图表与表格</span>
          <span className="font-mono text-muted-foreground tabular-nums">
            {blocked ? "2 / 4 同步" : "4 / 4 同步"}
          </span>
        </div>
        <div className="flex flex-col divide-y">
          {bindings.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 py-2.5 transition-colors hover:bg-muted/20"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-muted-foreground">
                    {item.code}
                  </span>
                  <span className="truncate font-medium text-foreground">{item.title}</span>
                </div>
                <span className={item.stale ? "text-destructive" : "text-muted-foreground"}>
                  {item.section} · {item.stale ? "上游已更新，需同步快照" : "已锁定 v2 快照"}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onOpenObject(item.id, { newTab: true })}
              >
                打开
                <ArrowUpRightIcon aria-hidden />
              </Button>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-foreground">AIAA Journal · 投稿前一致性</span>
          <Badge variant={blocked ? "destructive" : "secondary"}>
            {blocked ? "1 项阻断" : "可投稿"}
          </Badge>
        </div>

        <div className="flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">图表与表格同步</span>
            <span className="font-mono font-medium text-foreground tabular-nums">
              {blocked ? "2 / 4" : "4 / 4"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={
                blocked
                  ? "h-full w-1/2 rounded-full bg-destructive"
                  : "h-full w-full rounded-full bg-foreground"
              }
            />
          </div>
          {blocked ? (
            <p className="text-destructive">
              Results §3.2 引用了过期表格 Tab.2，已阻止导出最终投稿包。
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x border-y text-xs">
        <div className="flex flex-col gap-0.5 py-2.5 pr-3">
          <span className="text-muted-foreground">目标期刊</span>
          <span className="font-semibold text-foreground">AIAA J.</span>
        </div>
        <div className="flex flex-col gap-0.5 px-3 py-2.5">
          <span className="text-muted-foreground">篇幅</span>
          <span className="font-mono font-semibold text-foreground tabular-nums">11 页 · 6.8k</span>
        </div>
        <div className="flex flex-col gap-0.5 py-2.5 pl-3">
          <span className="text-muted-foreground">引文核实</span>
          <span className="font-mono font-semibold text-foreground tabular-nums">18 / 18</span>
        </div>
      </div>

      <div className="flex flex-col divide-y">
        <CheckRow label="Introduction · 18 条文献锚点" value="全部核实" />
        <CheckRow label="§3.1 主工况 · Tab.1 & Fig.3" value="已同步" />
        <CheckRow
          label="§3.2 攻角消融 · Tab.2 & Fig.4"
          value={blocked ? "来源过期" : "已同步"}
          failed={blocked}
          action={
            blocked ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onOpenObject("tbl-abl-1", { newTab: true })}
              >
                去刷新
                <ArrowUpRightIcon aria-hidden />
              </Button>
            ) : undefined
          }
        />
        <CheckRow label="LaTeX 双栏编译检查" value="0 errors" />
      </div>

      <div className="grid grid-cols-2 gap-2 border-t pt-3">
        {blocked ? (
          <Button
            type="button"
            size="xs"
            onClick={() => onOpenObject("tbl-abl-1", { newTab: true })}
          >
            <RefreshCwIcon aria-hidden />
            先刷新 Tab.2
          </Button>
        ) : (
          <Button
            type="button"
            size="xs"
            onClick={() => onAsk("论文手稿 · 导出投稿包", "生成 AIAA Journal 双栏 LaTeX 源码与高清矢量图投稿压缩包。")}
          >
            <DownloadIcon aria-hidden />
            导出投稿包
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => onAsk("论文手稿 · 审稿自查", "按 AIAA Journal 审稿人视角对 Results §3 做一次措辞与证据强度自查。")}
        >
          审稿人自查
        </Button>
      </div>
    </div>
  )
}
