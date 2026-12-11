# 画廊索引（Gallery Index）

组件画廊的「资产 ↔ 展位」关系不再散落在 18 个 demo 模块和 165 KB 的 `registry.json` 里，而是由脚本生成一份只读快照：

```text
registry.json（306 项资产） ─┐
                            ├─► scripts/gallery-index.mjs ─► app/_lib/gallery-snapshot.json ─► app/_lib/gallery-index.ts ─► UI
app/_demos/*.demo.tsx（178 展位） ─┘
app/_lib/gallery-slices.json（17 个 slice 定义） ─┘
```

- **资产（asset）**：`registry.json` 里的一条注册项，按 `name` 唯一。
- **展位（placement）**：demo 模块里一个带 `id` + `registryName` 的对象，是一个可截图、可锚定的预览位。
- **切片（slice）**：界面上可单独浏览的一组展位（总览页 3 个 + 批量画廊 14 个）。

一个资产可以被多处预览，但展位 `id` 全局唯一。目前唯一的重复是 `approval-panel`：`block-composer-takeovers`（三类接管卡同台）与 `single-approval-panel`（单件卡片）。重复必须保持在 `duplicates` 里可见，UI 要显示「2 处预览」而不是去重。

## 命令

```bash
cd registry-web
pnpm gallery:write   # 重新生成 app/_lib/gallery-snapshot.json
pnpm gallery:check   # 校验快照与源码一致（漂移即 exit 1）
pnpm gallery:test    # node --test：结构、覆盖、重复、确定性、落盘一致性
```

`gallery:check` 是提交前的硬闸门：改了 demo、增删了 registry 资产、调整了 slice，都必须重新 `gallery:write`。快照没有时间戳，排序完全确定，因此同一份源码永远生成同一份字节。

## 新增一个组件（或一个展位）

1. 在 `registry.json` 注册资产，`files[].path` 写**仓库相对路径**（`registry/...`，不带 `registry-web/` 前缀）；主题资产的路径固定为 `registry/themes/<name>.json`。
2. 在对应的 demo 模块里加展位：`id`（页内锚点，全局唯一）、`registryName`（必须与注册名一致）、`title`、`description`、`keywords`；组合展位再加 `navTitle`。
3. 如果新建了 demo 模块，把它登记到 `app/_lib/gallery-slices.json` 的某个 slice 的 `files` 里，并在对应的页面（`app/page.tsx` 或 `app/batch/page.tsx`）挂上渲染入口。
4. 运行 `pnpm gallery:write && pnpm gallery:test`。
5. 如果新组件确实没有独立展位（内部子组件、纯 hook/lib、主题），脚本会把它判为 `internal` / `theme` 并放行；如果它是**可独立安装的 block/ui 却没有展位**，脚本会报错，要求在 `scripts/gallery-index.mjs` 的 `KNOWN_UNPREVIEWED` 里写明原因——「悄悄漏掉」是不允许的。

## 覆盖分类（coverage）

| 分类 | 含义 | 当前数量 |
| --- | --- | --- |
| `previewed` | 至少有一个展位 | 177 |
| `internal` | 无展位，但被其他资产的 `registryDependencies` 引用 | 120 |
| `leaf` | 无展位、也无人依赖，是可独立安装的叶子资产（名单见 `KNOWN_UNPREVIEWED`） | 7 |
| `theme` | 主题资产，天然没有组件展位 | 2 |

> 306 = 177 + 120 + 7 + 2。`registry:theme` 的 3 个主题里，`theme-studio` 有展位（`tokens`），另外两个计入 `theme`。

统计数字**只能**从快照读取（`GALLERY_STATS`），禁止在页面里硬编码 306/178；旧页面里写死的「232 项」就是漏更的先例。

## 结构约束（脚本会强制）

- 每个 `id` 与 `registryName` 必须出现在同一个对象字面量内，且 `id` 缩进不超过 6 个空格——避免把 fixtures 里的消息 id 误认为展位。
- `...SPREAD` 展开数组会被解析；数组定义在 `app/` 任意 `.tsx` 里都可以。
- 每个 `*.demo.tsx` 必须且只能归属一个 slice；一个 slice 可以跨多个 demo 文件（`session-mgmt` 就是两位作者各两个展位合并）。
- 展位引用的 `registryName` 必须存在于 `registry.json`。
- `files[].path` 必须真实存在（目录、散文描述都会让脚本失败）。
- demo 展位里的 `sourcePath` 必须指向真实**文件**（不是目录、不是 `globals.css & themes/*.json` 这类文案），否则源码抽屉会展示一个打不开的位置。

## 为什么不在 UI 里直接 import demo 数组

统一画廊需要「全部 178 个展位」的元数据，但直接把 18 个 demo 模块聚合进一个模块会把所有预览组件、品牌库（约 76 KB）和图表依赖一起打进 `/` 的首屏包。快照只保留名字、类型、路径、展位 id、覆盖分类，体积约 40 KB（gzip 后个位数 KB），预览组件仍由各页面按需 import。

PR3（统一画廊）只消费 `app/_lib/gallery-index.ts` 暴露的 `GALLERY_ASSETS` / `GALLERY_PLACEMENTS` / `GALLERY_SLICES` / `GALLERY_STATS`，不再自行解析源码。
