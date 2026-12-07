"use client"

import { Button } from "@/registry/ui/button"
import { Progress } from "@/registry/ui/progress"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverTitle,
} from "@/registry/ui/popover"
import type { IngestJob, IngestStage, LibraryData } from "./library-contract"
import type { ResearchRetrieval } from "./research-types"

const stageLabel: Record<IngestStage, string> = {
  queued: "排队",
  parsing: "解析中",
  deriving: "提取中",
  embedding: "向量化中",
  ready: "就绪",
  degraded: "已降级",
  failed: "失败",
  paused: "已暂停",
}
const extractorLabel: Record<string, string> = {
  "mineru-cli": "MinerU 本地",
  "mineru-precise": "MinerU 云端精准",
  "mineru-lite": "MinerU 云端轻量",
  "pdfjs-basic": "PDF.js 降级",
}
function StageTrack({ job }: { job?: IngestJob | undefined }) {
  const stages = [
    ["入队", !!job],
    ["MinerU 解析", job?.parseDone],
    ["图表 / 原句 / 指标提取", job?.deriveDone],
    ["DigUp 向量化", job?.embedDone],
  ] as const
  return (
    <ol aria-label="入库阶段" className="flex flex-wrap gap-1 text-xs">
      {stages.map(([label, done]) => (
        <li
          key={label}
          className={
            done
              ? "rounded bg-primary/10 px-1.5 text-foreground"
              : "rounded bg-muted px-1.5 text-muted-foreground"
          }
        >
          {done ? "✓ " : ""}
          {label}
        </li>
      ))}
    </ol>
  )
}
export function IngestQueuePopover({ ingest, onControl }: LibraryData) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="xs" variant="outline" disabled={!ingest}>
          队列明细 ({ingest?.jobs.length ?? "—"})
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="解析队列"
        className="max-h-80 overflow-y-auto"
      >
        <PopoverTitle>解析队列</PopoverTitle>
        {!ingest?.jobs.length && (
          <p className="py-3 text-xs text-muted-foreground">暂无入库任务</p>
        )}
        {ingest?.jobs.map((job) => (
          <article
            key={job.sourceId}
            className="space-y-2 border-b py-3 text-xs last:border-0"
          >
            <h3 className="truncate font-medium" title={job.title}>
              {job.title}
            </h3>
            <StageTrack job={job} />
            <p>
              {stageLabel[job.stage]} ·{" "}
              {extractorLabel[job.extractor ?? ""] ??
                job.extractor ??
                "尚未选定解析器"}{" "}
              {job.errorCode}
            </p>
            {job.stage === "queued" && (
              <Button
                size="xs"
                variant="outline"
                disabled={!onControl}
                onClick={() =>
                  onControl?.({ action: "prioritize", sourceId: job.sourceId })
                }
              >
                置顶优先
              </Button>
            )}
            {(job.stage === "failed" || job.stage === "degraded") && (
              <Button
                size="xs"
                variant="outline"
                disabled={!onControl}
                onClick={() =>
                  onControl?.({ action: "retry-one", sourceId: job.sourceId })
                }
              >
                重试
              </Button>
            )}
          </article>
        ))}
      </PopoverContent>
    </Popover>
  )
}
export function IngestBanner({
  data,
  retrieval,
  onModels,
}: {
  data: LibraryData
  retrieval: ResearchRetrieval
  onModels?: (() => void) | undefined
}) {
  const { ingest, onControl } = data
  const active = ingest?.jobs.find((job) =>
    ["parsing", "deriving", "embedding"].includes(job.stage),
  )
  return (
    <section
      data-slot="ingest-banner"
      aria-label="后台入库"
      className="flex shrink-0 flex-wrap items-center gap-3 border-b bg-muted/30 px-3 py-2 text-xs"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate font-medium" title={active?.title}>
          {active?.title ??
            (ingest
              ? ingest.paused
                ? "入库已暂停"
                : "入库队列"
              : "队列状态不可用")}
        </p>
        <StageTrack job={active} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="w-16 text-center tabular-nums">
          {ingest ? `${ingest.done}/${ingest.total}` : "—"}
          <Progress
            aria-label="总入库进度"
            value={ingest?.total ? (ingest.done * 100) / ingest.total : 0}
          />
        </div>
        <Button
          variant="outline"
          size="xs"
          disabled={!onControl || !ingest}
          onClick={() =>
            onControl?.({ action: ingest?.paused ? "resume" : "pause" })
          }
        >
          {ingest?.paused ? "继续" : "暂停"}
        </Button>
        <Button
          variant="ghost"
          size="xs"
          disabled={!onControl}
          onClick={() => onControl?.({ action: "scan" })}
        >
          扫描
        </Button>
        <IngestQueuePopover {...data} />
        <Button
          size="xs"
          variant="secondary"
          disabled={!onModels}
          onClick={onModels}
          title={retrieval.reason}
        >
          {ingest?.mineruChannel ?? "解析器待确认"} ·{" "}
          {
            { keyword: "R0 关键词", semantic: "R1 语义", image: "R2 图文" }[
              retrieval.mode
            ]
          }
          {retrieval.degraded ? " · 去配置" : ""}
        </Button>
      </div>
    </section>
  )
}
