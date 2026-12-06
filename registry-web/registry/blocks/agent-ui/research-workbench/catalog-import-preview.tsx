"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  FileCode2Icon,
  FolderGit2Icon,
  GitCommitHorizontalIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react"

import {
  selectedImportIds,
  type CatalogImportPlan,
} from "@/registry/lib/catalog-import-plan"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import { Input } from "@/registry/ui/input"
import { Textarea } from "@/registry/ui/textarea"

export interface CatalogImportRepoFields {
  root: string
  revision: string
  paths: string
}

export interface CatalogImportLicenseReview {
  license: string
  evidence: string
  reviewed: boolean
  licenseLocked?: boolean
}

export type CatalogImportPreviewProps = {
  source: string
  onSourceChange: (source: string) => void
  onPreview: (source: string) => void
  plan: CatalogImportPlan | null
  selectedIds: readonly string[]
  onSelectionChange: (ids: string[]) => void
  onConfirm: (planId: string, ids: string[]) => void
  /** 可选：锁定仓库目录、完整 Git 提交号与相对路径列表（收编原业务仓外挂表单） */
  repoFields?: CatalogImportRepoFields
  onRepoFieldChange?: (
    key: keyof CatalogImportRepoFields,
    value: string
  ) => void
  /** 可选：逐项许可证与授权依据人工复核（收编原业务仓外挂复核框） */
  reviewer?: string
  onReviewerChange?: (reviewer: string) => void
  reviews?: Readonly<Record<string, CatalogImportLicenseReview>>
  onReviewChange?: (
    itemId: string,
    patch: Partial<CatalogImportLicenseReview>
  ) => void
  pending?: boolean
  message?: string
  error?: string
  className?: string
}

const CHANGE_BADGE = {
  add: { label: "新增入库", cls: "bg-success/12 text-success" },
  update: { label: "版本更新", cls: "bg-info/12 text-info" },
  unchanged: { label: "无变化", cls: "bg-muted text-muted-foreground" },
  blocked: { label: "安全拦截", cls: "bg-destructive/15 text-destructive" },
} as const

function DiffCollapsible({
  before,
  after,
}: {
  before?: string | undefined
  after?: string | undefined
}) {
  const [open, setOpen] = React.useState(false)
  if (before === undefined && after === undefined) return null

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
        <FileCode2Icon aria-hidden="true" className="size-3.5" />
        <span>查看转化前后内容差异</span>
        <ChevronDownIcon
          aria-hidden="true"
          className={cn(
            "size-3.5 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 grid gap-2 @lg/import:grid-cols-2">
        {before !== undefined ? (
          <div className="flex flex-col gap-1 rounded-lg border border-border/60 bg-muted/35 p-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              当前已装版本
            </span>
            <pre className="max-h-44 overflow-auto font-mono text-xs leading-5 whitespace-pre-wrap break-words text-foreground">
              {before}
            </pre>
          </div>
        ) : null}
        {after !== undefined ? (
          <div className="flex flex-col gap-1 rounded-lg border border-border/60 bg-background p-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              待导入转化后内容
            </span>
            <pre className="max-h-44 overflow-auto font-mono text-xs leading-5 whitespace-pre-wrap break-words text-foreground">
              {after}
            </pre>
          </div>
        ) : null}
      </CollapsibleContent>
    </Collapsible>
  )
}

export function CatalogImportPreview({
  source,
  onSourceChange,
  onPreview,
  plan,
  selectedIds,
  onSelectionChange,
  onConfirm,
  repoFields,
  onRepoFieldChange,
  reviewer,
  onReviewerChange,
  reviews,
  onReviewChange,
  pending,
  message,
  error,
  className,
}: CatalogImportPreviewProps) {
  const current = plan?.source === source.trim() ? plan : null
  const selected = current ? selectedImportIds(current, selectedIds) : []

  return (
    <section
      data-slot="catalog-import-preview"
      aria-busy={pending}
      className={cn(
        "@container/import flex min-w-0 flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4 text-card-foreground shadow-2xs",
        className
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FolderGit2Icon aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-card-foreground">
              外部开源科研技能与智能体收编工作台
            </h3>
            <p className="text-xs text-muted-foreground">
              支持从 OpenScience 等开源仓库按锁定 Commit 预览、核验许可证与依赖后再转化入库
            </p>
          </div>
        </div>
        <Badge variant="outline">安全沙箱预览</Badge>
      </header>

      <form
        className="grid min-w-0 gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (source.trim() && !pending) onPreview(source.trim())
        }}
      >
        {repoFields && onRepoFieldChange ? (
          <div className="grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-3.5 @lg/import:grid-cols-2">
            <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
              已配置的本地仓库目录
              <Input
                value={repoFields.root}
                disabled={pending}
                placeholder="如：E:/repos/openscience"
                onChange={(e) => onRepoFieldChange("root", e.target.value)}
              />
            </label>
            <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
              完整 Git 提交号（40 位哈希）
              <Input
                value={repoFields.revision}
                disabled={pending}
                placeholder="完整 40 位提交号，确保来源可复现"
                onChange={(e) => onRepoFieldChange("revision", e.target.value)}
              />
            </label>
            <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground @lg/import:col-span-2">
              相对文件路径（每行一个）
              <Textarea
                rows={3}
                value={repoFields.paths}
                disabled={pending}
                placeholder={"skills/literature-triage/SKILL.md\nagents/citation-auditor.md"}
                onChange={(e) => onRepoFieldChange("paths", e.target.value)}
              />
            </label>
          </div>
        ) : null}

        <div className="flex flex-wrap items-end gap-2.5">
          <label className="grid min-w-0 flex-1 gap-1 text-xs font-medium text-muted-foreground">
            导入来源 / 仓库标识
            <Input
              placeholder="如：openscience-official 或本地快照名称"
              value={source}
              disabled={pending}
              onChange={(event) => onSourceChange(event.target.value)}
            />
          </label>
          <Button
            type="submit"
            variant="outline"
            disabled={!source.trim() || pending}
          >
            <SparklesIcon aria-hidden="true" />
            生成预览清单
          </Button>
        </div>
      </form>

      {message ? (
        <p
          role="status"
          className="rounded-xl border border-border/60 bg-muted/45 px-3 py-2 text-xs text-muted-foreground"
        >
          {message}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}

      {current ? (
        <div className="flex flex-col gap-3.5 border-t border-border/60 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h4 className="text-sm font-semibold text-card-foreground">
                核对待收编条目（{current.items.length}）
              </h4>
              <p className="flex flex-wrap items-center gap-1.5 break-all text-xs text-muted-foreground">
                <span>{current.source}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
                  <GitCommitHorizontalIcon aria-hidden="true" className="size-3" />
                  {current.commit}
                </span>
                <span>·</span>
                <span>{current.license}</span>
              </p>
            </div>
          </div>

          {current.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
              该来源没有可导入的技能或智能体条目。
            </p>
          ) : (
            <ul className="grid gap-2.5">
              {current.items.map((item) => {
                const checked = selected.includes(item.id)
                const disabled =
                  pending ||
                  item.change === "blocked" ||
                  item.change === "unchanged"
                const badge = CHANGE_BADGE[item.change]
                const review = reviews?.[item.id]

                return (
                  <li
                    key={item.id}
                    className={cn(
                      "grid gap-2.5 rounded-xl border p-3.5 transition-colors",
                      checked
                        ? "border-primary/50 bg-primary/5"
                        : "border-border/70 bg-muted/20"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        className={cn(
                          "flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium",
                          disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={(e) =>
                            onSelectionChange(
                              e.target.checked
                                ? [...selected, item.id]
                                : selected.filter((id) => id !== item.id)
                            )
                          }
                          className="size-4 rounded border-border accent-primary"
                        />
                        <span className="truncate text-card-foreground">
                          {item.name}
                        </span>
                      </label>

                      <div className="flex shrink-0 items-center gap-1.5 text-xs">
                        <Badge variant="secondary">
                          {item.kind === "skill" ? "科研技能" : "分身预设"}
                        </Badge>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-medium",
                            badge.cls
                          )}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>

                    <code className="break-all font-mono text-xs text-muted-foreground">
                      {item.sourcePath}
                    </code>

                    {item.warnings.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {item.warnings.map((warning, index) => (
                          <p
                            key={index}
                            className="flex items-start gap-1.5 text-xs text-warning"
                          >
                            <AlertTriangleIcon
                              aria-hidden="true"
                              className="mt-0.5 size-3.5 shrink-0"
                            />
                            <span>{warning}</span>
                          </p>
                        ))}
                      </div>
                    ) : null}

                    <DiffCollapsible before={item.before} after={item.after} />

                    {checked && onReviewChange ? (
                      <div className="grid gap-2.5 rounded-xl border border-border/70 bg-card p-3 @lg/import:grid-cols-2">
                        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                          许可证标识（SPDX）
                          <Input
                            value={review?.license ?? ""}
                            readOnly={review?.licenseLocked}
                            disabled={pending}
                            maxLength={1024}
                            placeholder="如：MIT / Apache-2.0"
                            onChange={(e) =>
                              onReviewChange(item.id, { license: e.target.value })
                            }
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                          授权依据（授权文件位置或说明）
                          <Input
                            value={review?.evidence ?? ""}
                            disabled={pending}
                            maxLength={65536}
                            placeholder="如：仓库根目录 LICENSE 文件"
                            onChange={(e) =>
                              onReviewChange(item.id, { evidence: e.target.value })
                            }
                          />
                        </label>
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground sm:col-span-2">
                          <input
                            type="checkbox"
                            checked={review?.reviewed ?? false}
                            disabled={
                              pending ||
                              !(review?.license ?? "").trim() ||
                              !(review?.evidence ?? "").trim()
                            }
                            onChange={(e) =>
                              onReviewChange(item.id, {
                                reviewed: e.target.checked,
                              })
                            }
                            className="size-4 rounded border-border accent-primary"
                          />
                          <span>已核对此项许可与依据（含依赖与权限边界）</span>
                        </label>
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}

          {selected.length > 0 && onReviewerChange ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-muted/35 p-3">
              <ShieldCheckIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-success"
              />
              <label className="flex min-w-0 flex-1 items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="shrink-0">复核人：</span>
                <Input
                  value={reviewer ?? ""}
                  disabled={pending}
                  maxLength={512}
                  placeholder="填写复核人姓名或标识以记录审计账本"
                  onChange={(e) => onReviewerChange(e.target.value)}
                />
              </label>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              disabled={pending || !selected.length}
              onClick={() => onConfirm(current.id, selected)}
            >
              <CheckCircle2Icon aria-hidden="true" />
              确认导入 <span className="tabular-nums">{selected.length}</span>{" "}
              项
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
