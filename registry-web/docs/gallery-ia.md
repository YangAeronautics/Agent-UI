# 画廊信息架构（四个入口）

组件从几十个长到三百多个之后，单条「组件走廊」不再成立：一行四列卡片墙只能按技术分类
（agent / motion / form-glue / feedback-display / nav-overlay）筛，而用户找组件时想的是
「我要做会话列表」「我要一张审批卡」。这份文档描述 2026-12 起的两层结构：
**入口回答「从哪儿找」，用途分组回答「拿它做什么」**。

## 1. 四个顶级入口

| 入口 | 视图 id | 内容 | 计数来源 |
| --- | --- | --- | --- |
| 按用途找 | `purpose` | 85 个可单独预览的原子组件，按 8 个任务分组 | `SINGLE_COMPONENT_ITEMS` |
| 全部资产 | `assets` | 306 项注册资产的元数据卡，含 129 项无展位资产 | `GALLERY_STATS.registry.total` |
| 组合案例 | `booths` | 20 个全宽展位 + 三个整页场景 + `/batch` 入口 | `COMPOUND_BLOCK_ENTRIES` |
| 设计底座 | `tokens` | L0 令牌展位 + 三套主题元数据卡 | `GALLERY_ASSETS` 中 `type === "theme"` |

四个入口共用顶栏的同一个搜索框。搜索是**按入口归一**的：
在「按用途找」只筛卡片，在「全部资产」筛 306 条元数据（含注册名与源码路径），
在「组合案例」筛展位标题与关键词。空结果时给出跨入口跳转，而不是一句「没有结果」。

## 2. 按用途分组

成员表在 [`app/_lib/gallery-groups.json`](../app/_lib/gallery-groups.json)，八个分组：

| 分组 id | 名称 | 典型组件 |
| --- | --- | --- |
| `agent-run` | Agent 执行与协作 | `fx-agent-thinking`、`tool-call-card`、`approval-panel`、`question-panel` |
| `conversation` | 对话与输入 | `message`、`bubble`、`markdown-view`、`attachment`、`input-group` |
| `canvas` | 画布与产物 | `canvas-*-node`、`canvas-selection-bar`、`deliverable-card` |
| `workspace` | 工作区与账号 | `sidebar`、`command-palette`、`memory-index`、`user-menu` |
| `forms` | 表单与控件 | `button`、`select`、`switch`、`field`、`combobox` |
| `structure` | 数据与结构展示 | `data-table`、`masonry`、`steps`、`pagination`、`empty` |
| `overlay` | 浮层与布局 | `tabs`、`popover`、`sheet`、`scroll-area`、`collapsible` |
| `feedback` | 反馈与状态 | `alert`、`progress`、`spinner`、`skeleton`、`fx-*` |

两条硬性约束由 `gallery:check` 强制（`validateGroups()`）：

1. 单一组件走廊里的每个注册名**必须且只能**出现在一个分组的 `members` 里；
2. 分组里不允许出现画廊里不存在的注册名（拼写错误会立刻失败）。

漏归类会让 `/` 的分组计数与卡片数对不上，所以宁可报错，也不静默落到「尚未归类」。

分组只覆盖「可单独预览」的原子组件。复合块按展位标题与关键词搜索，纯源码资产在「全部资产」里
按注册名、标题、说明与源码路径搜索——两类资产不强行塞进同一套任务分组，避免出现
「点开分组却只有一张元数据卡」的落差。

### 新增一个单一组件

```bash
# 1. 在 demo 里加卡片（id + registryName）
# 2. 在 gallery-groups.json 相应分组的 members 里加注册名
cd registry-web
pnpm gallery:check   # 漏归类会列出名字
pnpm gallery:write   # 更新 gallery-snapshot.json
```

## 3. 深链契约

静态导出（`output: "export"` + `trailingSlash: true`）没有路由处理器，也不能在服务端读
查询参数，所以深链只用 fragment，并在客户端 `useEffect` 里解析：

| 形态 | 含义 | 落地行为 |
| --- | --- | --- |
| `/#<placementId>` | 某个展位或卡片，如 `/#block-composer-takeovers` | 切到对应入口，滚动到展位 |
| `/#single-message` | 某张卡片 | 切到「按用途找」，选中该组件所在分组，滚动到卡片 |
| `/#group-conversation` | 用途分组 | 切到「按用途找」并只显示该组 |
| `/#card-block-kpi-row` | 纯源码资产元数据卡 | 切到「全部资产」，滚动到卡片 |
| `/batch/#slice-q1` | 批量画廊的切片 | 批量页直接落到该切片 |

批量画廊里的组件（72 个展位）不复制到总览页：在「全部资产」点开这类资产会提示
「该组件在批量画廊的 `<slice>` 切片里」，并给出 `/batch/#slice-<id>` 链接。

写回一律用 `history.replaceState(null, "", "#…")`：

- 不产生历史记录，不触发页面跳转；
- 不会让静态导出的路径多一层；
- 页面滚动由 `scrollIntoView` 显式控制，不依赖浏览器默认的 fragment 行为。

## 4. 与注册表的关系

- `registry.json` / `public/r/*.json` 是分发契约，本页只读 `gallery-snapshot.json`；
- 资产数字（306 / 177 / 120 / 7 / 2）全部来自 `GALLERY_STATS`，页面不硬编码；
- 新增入口或分组时不新增资产映射表：`groups` 是资产模型上的一个标签维度，
  与 `slice`（展示位置）正交。

## 5. 改动边界

PR3 只改「怎么逛」：

- 不动 `registry/**`、`registry.json`、`public/r/**`；
- 不动 `app/_demos/**` 的 fixture 与顺序；
- 不改 `PreviewBooth` 的 DOM 契约（`id`、`scroll-mt-20`、`h2`、`@container/main`、视口预设、CLI 文案）；
- 不改 `use-theme-config` 的 localStorage key 与事件名；
- `/batch/` 仍可独立访问，新增的只是 fragment 深链与返回链接。
