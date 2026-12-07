"use client"

import { useRef } from "react"
import { Button } from "@/registry/ui/button"
import { Input } from "@/registry/ui/input"
import { Switch } from "@/registry/ui/switch"
import { Progress } from "@/registry/ui/progress"
import type {
  EngineCommand,
  EnginePrefs,
  KeyName,
  ModelSettingsData,
  PackageAction,
  PackageId,
  PackageStatus,
} from "./library-contract"

const card =
  "min-w-0 space-y-3 rounded-xl border bg-card p-4 text-sm text-card-foreground"
const row = "flex flex-wrap items-center justify-between gap-2"
const select = "max-w-full rounded-md border bg-background px-2 py-1.5 text-sm"
const labels = {
  download: "下载",
  pause: "暂停",
  resume: "续传",
  verify: "重新校验",
}
export function packageAction(
  status?: PackageStatus["status"],
): PackageAction | undefined {
  if (status === "ready") return "verify"
  if (status === "downloading") return "pause"
  if (status === "paused" || status === "failed") return "resume"
  if (status === "missing") return "download"
}
function PackageRow({ id, data }: { id: PackageId; data: ModelSettingsData }) {
  const pkg = data.packages?.[id]
  const action = packageAction(pkg?.status)
  const states = {
    missing: "未下载",
    downloading: "下载中",
    paused: "已暂停",
    failed: "下载失败",
    ready: "已就绪",
  }
  const mb = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`
  return (
    <div className="space-y-1 border-t pt-3">
      <div className={row}>
        <span>
          {id === "text" ? "文本语义模型 · 310 MB" : "视觉投影器 · 555 MB"}
        </span>
        <Button
          variant="outline"
          size="xs"
          disabled={!action || !data.onPackage}
          onClick={() => action && data.onPackage?.(id, action)}
        >
          {action ? labels[action] : "状态未知"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        {pkg ? states[pkg.status] : "未获取模型状态"}{" "}
        {pkg?.verified && " · SHA-256 已校验"}{" "}
        {pkg?.received !== undefined && mb(pkg.received)}{" "}
        {pkg?.total !== undefined && `/ ${mb(pkg.total)}`}{" "}
        {pkg?.bytesPerSecond !== undefined && `${mb(pkg.bytesPerSecond)}/s`}{" "}
        {pkg?.reason}
      </p>
      {pkg?.total && pkg.received !== undefined ? (
        <Progress
          aria-label="模型包下载进度"
          value={Math.min(100, (100 * pkg.received) / pkg.total)}
        />
      ) : null}
    </div>
  )
}
function Credential({
  name,
  data,
}: {
  name: KeyName
  data: ModelSettingsData
}) {
  const input = useRef<HTMLInputElement>(null)
  const state = data.credentials?.[name]
  const label = name === "mineruApiKey" ? "MinerU API Key" : "视觉 API Key"
  return (
    <form
      className={row}
      onSubmit={(event) => {
        event.preventDefault()
        const field = input.current
        if (field?.value && data.onCredential) {
          const value = field.value
          field.value = ""
          data.onCredential(name, value)
        }
      }}
    >
      <label className="min-w-0 flex-1 text-xs">
        {label} ·{" "}
        {state
          ? state.configured
            ? `已配置 ${state.maskedHint ?? ""}`
            : "未配置"
          : "状态未知"}
        <Input
          ref={input}
          type="password"
          autoComplete="new-password"
          required
          disabled={!data.onCredential}
          placeholder="输入新密钥"
        />
      </label>
      <Button
        type="submit"
        size="xs"
        variant="outline"
        disabled={!data.onCredential}
      >
        更新密钥
      </Button>
      {state?.configured && (
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={!data.onCredential}
          onClick={() => data.onCredential?.(name, null)}
        >
          清除
        </Button>
      )}
    </form>
  )
}
export function ModelSettings({
  data = {},
}: {
  data?: ModelSettingsData | undefined
}) {
  const prefs = data.prefs ?? {}
  const command = (cmd: EngineCommand, label: string) => (
    <Button
      size="xs"
      variant="outline"
      disabled={!data.onCommand}
      onClick={() => data.onCommand?.(cmd)}
    >
      {label}
    </Button>
  )
  return (
    <section
      data-slot="research-model-settings"
      className="@container space-y-3"
    >
      {data.feedback && (
        <p role="status" className="break-words text-sm">
          {data.feedback}
        </p>
      )}
      <section className={card}>
        <h3 className="font-semibold">DigUp 多模态向量模型</h3>
        <p className="text-xs text-muted-foreground">
          {data.runtime ?? "引擎状态未知"} · {data.hardware ?? "硬件尚未测速"}
        </p>
        <div className={row}>
          {command("speed", "测速校准")}
          {command("directory", "存储目录…")}
          <span className="truncate text-xs" title={data.directory}>
            {data.directory}
          </span>
        </div>
        <label className={row}>
          下载源
          <select
            className={select}
            value={prefs.digupDownloadSource ?? ""}
            disabled={!data.onPreferences}
            onChange={(e) =>
              data.onPreferences?.({
                digupDownloadSource: e.target
                  .value as EnginePrefs["digupDownloadSource"],
              })
            }
          >
            <option disabled value="">
              未配置
            </option>
            <option value="huggingface">Hugging Face</option>
            <option value="hf-mirror">HF-Mirror</option>
            <option value="local">本地目录</option>
          </select>
        </label>
        {!data.packages?.text && !data.packages?.vision && <Button size="sm" variant="outline" disabled={!data.onPackage} onClick={() => data.onPackage?.("text", "download")}>下载模型包</Button>}
        <PackageRow id="text" data={data} />
        <PackageRow id="vision" data={data} />
        <div className={row}>
          <span className="text-xs tabular-nums">
            已索引 {data.indexedFigures ?? "—"} 张图表 /{" "}
            {data.indexedTexts ?? "—"} 段正文
          </span>
          {command("reindex", "重建索引")}
        </div>
      </section>
      <section className={card}>
        <h3 className="font-semibold">MinerU 文献版面解析</h3>
        {(
          [
            ["autoIngest", "后台入库自动解析"],
            ["allowCloudUpload", "允许向云端上传科研 PDF"],
          ] as const
        ).map(([key, label]) => (
          <label className={row} key={key}>
            {label}
            {prefs[key] === undefined ? (
              <span className="text-muted-foreground">状态未知</span>
            ) : (
              <Switch
                checked={prefs[key]}
                disabled={!data.onPreferences}
                onCheckedChange={(v) => data.onPreferences?.({ [key]: v })}
              />
            )}
          </label>
        ))}
        <label className={row}>
          解析通道
          <select
            className={select}
            disabled={!data.onPreferences}
            value={prefs.mineruChannel ?? ""}
            onChange={(e) =>
              data.onPreferences?.({
                mineruChannel: e.target.value as EnginePrefs["mineruChannel"],
              })
            }
          >
            <option disabled value="">
              未配置
            </option>
            <option value="auto">自动</option>
            <option value="local">本地 CLI</option>
            <option value="cloud">云端精准</option>
          </select>
        </label>
        <Credential name="mineruApiKey" data={data} />
        <div className={row}>
          {command("probe-local", "探测本地 CLI")}
          {command("test-cloud", "云端自检")}
        </div>
        <p className="text-xs text-muted-foreground">
          MinerU 不可用时由 PDF.js 提取文本，无法生成图表切片。
        </p>
      </section>
      <section className={card}>
        <h3 className="font-semibold">默认对话与图表精读模型</h3>
        {(
          [
            ["defaultModel", "默认对话模型"],
            ["visionModel", "视觉精读模型"],
          ] as const
        ).map(([key, label]) => (
          <label className={row} key={key}>
            {label}
            <select
              className={select}
              disabled={!data.models?.length || !data.onPreferences}
              value={prefs[key] ?? ""}
              onChange={(e) => data.onPreferences?.({ [key]: e.target.value })}
            >
              <option value="">跟随宿主</option>
              {prefs[key] && !data.models?.some((m) => m.id === prefs[key]) && (
                <option value={prefs[key]}>{prefs[key]}</option>
              )}
              {data.models?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <Credential name="visionApiKey" data={data} />
      </section>
    </section>
  )
}
