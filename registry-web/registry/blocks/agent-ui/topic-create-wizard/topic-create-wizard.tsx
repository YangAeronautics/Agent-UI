"use client"

import * as React from "react"
import { FolderPlus, Loader2, MessageSquare, X } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Chip } from "@/registry/ui/chip"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/registry/ui/field"
import { Input } from "@/registry/ui/input"
import { Progress } from "@/registry/ui/progress"
import { Spinner } from "@/registry/ui/spinner"
import { Textarea } from "@/registry/ui/textarea"

import {
  DEFAULT_DRAFT,
  DEFAULT_FOLDERS,
  DEFAULT_SESSIONS,
  type DraftFolder,
  type DraftSession,
  type TopicDraft,
} from "./topic-create-wizard-data"

export type WizardPhase = "form" | "organizing" | "card"

function copyDraft(source: TopicDraft): TopicDraft {
  return { ...source }
}

export interface TopicCreateWizardProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  /** Controlled phase. Leave undefined to let the block walk the steps itself. */
  phase?: WizardPhase
  onPhaseChange?: (phase: WizardPhase) => void
  draft?: TopicDraft
  onDraftChange?: (draft: TopicDraft) => void
  folders?: DraftFolder[]
  onAddFolder?: () => void
  onRemoveFolder?: (name: string) => void
  sessions?: DraftSession[]
  /** Opens the session library in select mode. */
  onPickSessions?: () => void
  onRemoveSession?: (id: string) => void
  /**
   * 自定义已关联会话的展示。产品可以传入真实会话卡（如 block-session-row），
   * 缺省仍用 Chip 摘要；回调不参与会话选择逻辑。
   */
  renderSession?: (session: DraftSession) => React.ReactNode
  /** Product-side work (reading folders, older sessions). Resolves when the card can be edited. */
  onOrganize?: () => void | Promise<void>
  onSave?: (draft: TopicDraft) => void
  /** Line shown while organising, so the wait explains itself. */
  organizingHint?: string
  className?: string
}

/**
 * Create-topic wizard: name the scope, optionally attach folders and imported sessions,
 * let the agent propose a question card, then save. Nothing is created until the last step,
 * so an abandoned dialog leaves no topic behind.
 */
export function TopicCreateWizard({
  open,
  onOpenChange,
  phase,
  onPhaseChange,
  draft,
  onDraftChange,
  folders = DEFAULT_FOLDERS,
  onAddFolder,
  onRemoveFolder,
  sessions = DEFAULT_SESSIONS,
  onPickSessions,
  onRemoveSession,
  renderSession,
  onOrganize,
  onSave,
  organizingHint = "正在整理所选会话与资料目录…",
  className,
}: TopicCreateWizardProps) {
  const [internalPhase, setInternalPhase] = React.useState<WizardPhase>("form")
  const [internalDraft, setInternalDraft] = React.useState<TopicDraft>(() =>
    copyDraft(draft ?? DEFAULT_DRAFT)
  )

  const current = phase ?? internalPhase
  const value = draft ?? internalDraft
  const setPhase = React.useCallback(
    (next: WizardPhase) => {
      if (phase === undefined) setInternalPhase(next)
      onPhaseChange?.(next)
    },
    [phase, onPhaseChange]
  )
  const setValue = React.useCallback(
    (patch: Partial<TopicDraft>) => {
      const next = { ...value, ...patch }
      if (draft === undefined) setInternalDraft(next)
      onDraftChange?.(next)
    },
    [draft, onDraftChange, value]
  )

  const canName = value.name.trim().length > 0

  async function organize() {
    if (!canName) return
    setPhase("organizing")
    try {
      await onOrganize?.()
    } finally {
      if (phase === undefined) setInternalPhase("card")
    }
  }

  function save() {
    if (!canName) return
    onSave?.(value)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className={cn(className)}>
        <DialogHeader>
          <DialogTitle>新建课题</DialogTitle>
          <DialogDescription>
            课题是会话、对象与画布的归属。资料目录只是允许读取的参考，不会搬动文件。
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-4">
          {current === "form" ? (
            <>
              <Field>
                <FieldLabel htmlFor="topic-name">课题名称</FieldLabel>
                <Input
                  id="topic-name"
                  value={value.name}
                  onChange={(event) => setValue({ name: event.target.value })}
                  placeholder="例如：城市夜跑热暴露与睡眠恢复"
                  autoFocus
                />
              </Field>

              <Field>
                <FieldLabel>资料目录</FieldLabel>
                {folders.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {folders.map((folder) => (
                      <Chip key={folder.name} color="gray" variant="subtle">
                        <span className="inline-flex items-center gap-1">
                          {folder.name}
                          {folder.fileCount != null ? (
                            <span className="text-muted-foreground">
                              · {folder.fileCount} 个文件
                            </span>
                          ) : null}
                          {onRemoveFolder ? (
                            <button
                              type="button"
                              aria-label={`移除目录 ${folder.name}`}
                              className="cursor-pointer text-muted-foreground hover:text-foreground"
                              onClick={() => onRemoveFolder(folder.name)}
                            >
                              <X className="size-3" />
                            </button>
                          ) : null}
                        </span>
                      </Chip>
                    ))}
                  </div>
                ) : null}
                {onAddFolder ? (
                  <Button variant="outline" size="sm" onClick={onAddFolder}>
                    <FolderPlus />
                    添加目录
                  </Button>
                ) : null}
                <FieldDescription>
                  只记录目录名与文件数，不读取文件正文。
                </FieldDescription>
              </Field>

              <Field>
                <FieldLabel>关联已有会话</FieldLabel>
                {sessions.length > 0 ? (
                  renderSession ? (
                    <div className="flex flex-col gap-1.5">
                      {sessions.map((session) => (
                        <React.Fragment key={session.id}>
                          {renderSession(session)}
                        </React.Fragment>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                    {sessions.map((session) => (
                      <Chip key={session.id} color="blue" variant="subtle">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="size-3" />
                          {session.source} · {session.title}
                          {onRemoveSession ? (
                            <button
                              type="button"
                              aria-label={`移除会话 ${session.title}`}
                              className="cursor-pointer text-muted-foreground hover:text-foreground"
                              onClick={() => onRemoveSession(session.id)}
                            >
                              <X className="size-3" />
                            </button>
                          ) : null}
                        </span>
                      </Chip>
                    ))}
                    </div>
                  )
                ) : null}
                {onPickSessions ? (
                  <Button variant="outline" size="sm" onClick={onPickSessions}>
                    从会话库选择
                  </Button>
                ) : null}
                <FieldDescription>
                  这些会话只作为整理问题卡的参考，之后仍可在课题里追加。
                </FieldDescription>
              </Field>
            </>
          ) : null}

          {current === "organizing" ? (
            <div
              className="flex flex-col items-center gap-3 py-8"
              aria-busy="true"
              aria-live="polite"
            >
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
              <p className="text-sm text-foreground">{organizingHint}</p>
              <p className="text-xs text-muted-foreground">
                不会自动拆题或启动任务；整理完仍由你确认。
              </p>
              <Progress value={null} className="w-56" />
            </div>
          ) : null}

          {current === "card" ? (
            <>
              <p className="text-sm text-muted-foreground">
                {sessions.length > 0
                  ? `由小准整理 · 可回溯到 ${sessions.length} 个会话`
                  : "没有可供整理的资料，已留空；可以直接填写。"}
              </p>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="card-name">课题名</FieldLabel>
                  <Input
                    id="card-name"
                    value={value.name}
                    onChange={(event) => setValue({ name: event.target.value })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="card-question">核心问题</FieldLabel>
                  <Textarea
                    id="card-question"
                    rows={2}
                    value={value.question}
                    onChange={(event) =>
                      setValue({ question: event.target.value })
                    }
                    placeholder="一句话说明要回答什么；不确定可以留空"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="card-goal">研究目标</FieldLabel>
                  <Textarea
                    id="card-goal"
                    rows={2}
                    value={value.goal}
                    onChange={(event) => setValue({ goal: event.target.value })}
                    placeholder="这项课题要达成什么"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="card-subject">研究对象</FieldLabel>
                  <Input
                    id="card-subject"
                    value={value.subject}
                    onChange={(event) =>
                      setValue({ subject: event.target.value })
                    }
                    placeholder="人群、场地、数据集"
                  />
                </Field>
              </FieldGroup>
            </>
          ) : null}
        </DialogBody>

        <DialogFooter>
          {current === "form" ? (
            <>
              <Button variant="ghost" onClick={() => onOpenChange?.(false)}>
                取消
              </Button>
              <Button
                variant="outline"
                onClick={() => setPhase("card")}
                disabled={!canName}
              >
                跳过整理，直接填写
              </Button>
              <Button onClick={() => void organize()} disabled={!canName}>
                {sessions.length > 0 ? "开始整理" : "下一步"}
              </Button>
            </>
          ) : null}

          {current === "organizing" ? (
            <>
              <Button variant="ghost" onClick={() => onOpenChange?.(false)}>
                取消
              </Button>
              <Button disabled>
                <Spinner className="size-4" />
                整理中
              </Button>
            </>
          ) : null}

          {current === "card" ? (
            <>
              <Button
                variant="ghost"
                onClick={() => setPhase("form")}
              >
                返回
              </Button>
              <Button onClick={save} disabled={!canName}>
                保存并进入课题
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
