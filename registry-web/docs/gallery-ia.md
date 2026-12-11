# 画廊信息架构（三个板块）

组件从几十个长到三百多个之后，试过「按用途找 / 全部资产 / 组合案例 / 设计底座」四个入口，
但「全部资产」把注册表的内部依赖摊成了没有预览的卡片墙，反而让人以为画廊缺了一半。
现在回到**三个板块**，后来并入的所有东西都归进这三块：

| 板块 | 视图 id | 内容 | 计数来源 |
| --- | --- | --- | --- |
| 单一组件 | `singles` | 原子组件卡片墙：总览页 85 张 + 批量画廊 16 张单件卡 | `SINGLE_COMPONENT_ITEMS` + 批量 `items` |
| 组合组件 | `compounds` | 复合块与整块页面：总览 20 个展位 + 批量画廊 56 个展位，按切片 chip 切换 | `COMPOUND_BLOCK_ENTRIES` + 批量 `entries` |
| 设计底座 | `tokens` | L0 令牌与中文混排展位 + 三套主题元数据卡 | `tokensTypographyDemo` + `type === "theme"` |

三个板块共用顶栏同一个搜索框，搜索按板块各自归一，空结果给出跨板块跳转。

## 1. 后来并入的东西落在哪

| 后来加入的内容 | 归属 | 呈现方式 |
| --- | --- | --- |
| 批量画廊 72 个展位 | 组合组件（56 个块级展位）+ 单一组件（16 张单件卡） | 组合组件顶部按切片 chip 切换；单件卡并入卡片墙 |
| 119 项内部源码依赖（`block-accent`、`agent-avatar`、数据文件） | 组合组件 | 不单独成列表；作为所属块 `registryDependencies` 的「依赖」行显示在展位下方 |
| 依赖闭包里走不到的内部源码 | 组合组件 | 页尾折叠区（7 项，如 `token-input-*` 的分片与 `use-dismiss-on-outside-press`） |
| 3 套主题资产 | 设计底座 | 主题元数据卡（`CatalogAssetCard`），不混进组件列表 |
| 3 个整页场景（画布 / 工作台 / 模板） | 组合组件 | 顶部「整页场景」链接 |
| `/batch` 独立页 | 组合组件 | 顶部入口保留，深链 `batch/#slice-<id>` 仍有效 |

依赖关系取自 `registry.json` 的 `registryDependencies`（快照里已归一到 `dependencies` 字段），
**不用目录推断**：同一目录常放多个无关块，按目录挂附件会把 A 块的子部件显示到 B 块下面。
从 77 个展位块出发做一次依赖闭包，305 项资产里 260 项可达；119 项内部源码全部至少被
一个资产依赖，其中 7 项无法从展位走到（`token-input-*` 分片与 `use-dismiss-on-outside-press`），
收在页尾折叠区。单个展位最多列 6 个直接依赖，其余显示为 `+N`。

## 2. 单一组件

卡片墙一行四列，五类筛选用 demo 里的 `category`（智能体与对话 / 动效原语 / 表单与粘合剂 /
展示与状态反馈 / 导航与浮层容器）。卡片内组件可直接交互，右下角图标打开源码抽屉，
悬停右上角可复制 CLI 安装命令。

批量画廊并入的 16 张单件卡按 `registryName` 去重后合入，避免同一个组件出现两次。

## 3. 组合组件

顶部一排 chip：`整页与复合块 20` + 十个块级切片 + 会话历史管理。一次只渲染一组展位，
既保留逐片核对的意义，也不会让 76 个展位同时挂在 DOM 上。

每个展位沿用 `PreviewBooth` 的既有契约（`id`、`scroll-mt-20`、`h2`、`@container/main`、
100% / 560px / 375px 视口预设、CLI 文案），展位下方多一行「依赖」，列出该块在注册表里
声明的 `registryDependencies`（最多 6 个，其余 +N），`title` 上是仓库相对路径。

## 4. 设计底座

令牌与中文混排展位，加三套主题的元数据卡（Caffeine / Mono / Studio）。主题卡说明为什么
它不作为单个组件预览，并提供复制主题安装命令。

## 5. 深链

静态导出（`output: "export"` + `trailingSlash: true`）没有路由处理器，也不能在服务端读
查询参数，所以深链只用 fragment，客户端 `useEffect` 里解析：

| 形态 | 落地行为 |
| --- | --- |
| `/#<placementId>` | 切到对应板块，滚动到展位 / 卡片 |
| `/#slice-<sliceId>` | 切到「组合组件」并选中该切片 |
| `/#card-<themeName>` | 切到「设计底座」并滚到主题卡 |
| `/batch/#slice-<id>` | 批量画廊独立页落到该切片 |

写回一律 `history.replaceState(null, "", "#…")`：不产生历史记录、不触发跳转、不让静态路径
多一层；滚动由 `scrollIntoView` 显式控制。

## 6. 与注册表的关系

- `registry.json` / `public/r/*.json` 是分发契约，页面只读 `gallery-snapshot.json`；
- 计数来自 demo 数组与 `GALLERY_ASSETS`，页面不硬编码总数；
- 切片表在 [`app/_demos/batch-slices.ts`](../app/_demos/batch-slices.ts)，总览的「组合组件」
  与 `/batch` 读同一份，不允许各写一套。

## 7. 改动边界

- 不动 `registry/**`、`registry.json`、`public/r/**`（快照漂移修复只重新生成 `gallery-snapshot.json`）；
- 不动 `app/_demos/**` 的 fixture 与顺序（`batch-slices.ts` 只是把切片表从 `/batch` 页搬出来）；
- 不改 `PreviewBooth` 的 DOM 契约与 `use-theme-config` 的存储 key。
