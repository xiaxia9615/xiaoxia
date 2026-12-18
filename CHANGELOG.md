# 变更日志

本项目所有重要变更记录于此文件。
格式参考 [Keep a Changelog](https://keepachangelog.com/)。

---

## 2026-12-18

### Changed
- **交易功能关闭（合规降级）**：仅 ICP 备案（苏ICP备2024132572号），无经营性 ICP/EDI 许可证，在线收费存在合规风险
  - 新增 `config/trading.php`（`TRADING_ENABLED` 开关，默认 false）
  - `OrderController::paySubmit` / `buyAdd` / `store` / `pay` 加守卫 → 403
  - `WalletController::deposit` / `freeze` 加守卫 → 403
  - `SkillCallController` / `SkillGatewayController` 加守卫 → 403
  - 前端商品详情「立即购买」「加入购物车」按钮禁用
  - 保留：商品/技能/文章展示、注册登录、个人中心、收藏、地址
- **首页改为时钟 + 快捷入口**：去掉玄学包装（阴阳八卦/阵法推演），改为直白的项目介绍
- **品牌名统一**：小夏生活 → 嗣夏（header / footer / login / i18n / articles）
- **联系客服**：footer 改为企业微信客服链接（`work.weixin.qq.com/kfid/...`）

### Fixed
- **schema.d.ts 与后端对齐**：补 29 个未同步接口；新增路径漂移检查（`check-schema-paths.sh` / `check-schema-drift.sh`）
- **前端测试基础设施**：新增 `src/test/setup.ts`（jest-dom + cleanup + jsdom 兜底）；`vitest.config.ts` 加 setupFiles
- **`fetchProduct` 返回 null**：修复 TanStack Query v5 拒绝 `undefined` 导致 404 被误报为「网络异常」

### Test
- 后端测试 268 → **271 passed**（含 `TradingDisabledTest` 守卫验证）
- 前端测试 32 → **48 passed**（补 `use-place-order` / `use-product-detail`）

## 2026-12-13

### Changed
- **依赖升级**：后端 39 个包（laravel/framework 13.46、phpstan 2.4、sanctum 4.5 等），前端 162 个包（Vite 8.4.2、Vitest 5.1.2、Radix 全家桶、TanStack 系列）
- **PHPStan 死规则清理**：`--fix` 清 7 条失效 ignore 规则，配置收紧到 `reportUnmatchedIgnoredErrors` 默认
- **mock 路由条件修正**：`routes/api.php` 的 notify mock 改用 `payment.allow_mock` 开关，`phpunit.xml` 补 `APP_ENV=testing`

### Fixed
- **ESLint exhaustive-deps**：`use-product-detail.ts` 解构 `productQuery` 稳定依赖，`--max-warnings=0` 下 0 warning
- **商品交易链路单一真相源**（重大）：
  - `Product` 类型新增 `source: "api" | "demo"` 字段
  - `fetchProducts` / `fetchProduct` 去掉静默 fallback，失败抛错或返回 `undefined`
  - `use-product-detail.ts` 引入 `ProductState` 四态状态机（loading / notfound / error / ok）
  - 详情页接状态机：loading 骨架、notfound「商品不存在或已下架」、error「加载失败」+ 重试
  - 演示商品购买/加购按钮置灰，不再「点了才知道不能买」

### Removed
- 删除临时源码导出页 `/source-export`，Vite 打包产物减少 ~1.28 MB
- 删除 `CONTRIBUTING.md`（内容已并入 README 贡献节）
- 删除 `docs/audit-2026-11-14.md`（一次性排查报告，结论已并入 known-issues / tech-debt）
- 清理 17 个测试订单，账本仍平衡
- 清理 Nginx 备份配置 2 个

### Docs
- README 重写（26 → 256 行），补全定位、功能清单、技术栈、架构、快速开始、质量保障、文档索引、部署
- 修正 README 5 处与实际不符的表述（PHPStan Level 5、TypeScript 6.x、团队前端未接入、个人中心空实现、管理后台 16 页）
- 认证表述精确化：Sanctum 为主，UID 签名未启用
- `known-issues.md`：关闭 2 条（KI-TMP-01、KI-P2-07）、删除 1 条作废条目（KI-P2-05）、修正 1 条数字（KI-P1-04 四个→五个模块），待处理 20 → 17
- `progress.md`：测试基线 224 → 229、HEAD 同步
- 新增 `scripts/health-audit.sh`（系统性体检脚本）

### Ops
- Nginx 访问日志开启（`/var/log/nginx/xiaoxia.access.log` + error.log）
- logrotate 配置：每日轮转、保留 14 天、压缩

---

## 2026-12-01 ~ 2026-12-11

### Added
- 支付回调闭环 + 5 分钟定时对账兜底
- 商品表单金额单位对齐毫（×100 → ×1000）
- 首页「离位·能力」板块，展示技能市场前 4 个技能
- `laravel-review` AI 审查技能（4 个检查文件）
- 全量测试脚本（Pint + PHPStan + PHPUnit + TS + ESLint + Vitest + Build）
- 技能订单状态展示与统计
- 订单状态契约测试

### Changed
- LICENSE 从 AGPL 改为 proprietary，删除商业双轨表述
- ESLint 改为全量 `--max-warnings=0`，RHF watch 已知 warning 局部禁用
- 测试环境强制 mock 网关 + 日志走 null channel
- 金额展示统一按毫（`/100` → `/1000`）

### Fixed
- **支付回调补平台收款 + 手续费分录**，修复平台账户余额缺口
- 修复金额单位多乘 10 倍（price 和 amount 均为毫）
- `Pay::config` 加 `_force` 强制覆盖单例，修复真实网关 `ServiceNotFoundException`
- `UidAuth` 同步用户到默认 guard，修复 `auth()->id()` 为 null 导致管理端写入失败
- 购物订单支付回调闭环 + 定时对账兜底

### Removed
- 删除过时的 hash 路由时代 E2E 测试（与 TanStack Router 不兼容）
- 删除 CLA 协议，历史文档标注 AGPL 已废弃

---

## 2026-11-30

### Fixed
- **鉴权修复**：补全了 `fetchComments` 缺失的 `auth: true`，解决评论接口 401 未授权问题
- **参数对齐**：将 `fetchFavorStatus` 的传参由 `id` 修正为 `product_id`，解决收藏接口 422 报错
- **图片路径重构**：抽离全局函数 `resolveImageUrl(path)`（位于 `src/lib/utils.ts`），在 API 层所有 `toXxx` 映射函数中统一处理图片域名拼接，彻底解决全站商品图、订单图裂开的 Bug
- **购物车下单漏洞修复**：针对后端 `buyAdd` 仅支持单件商品的限制，前端 `pay.ts` 改为遍历循环下单，解决多选商品漏买问题

### Architecture Notes
- 数据库中 `products` 表图片字段名为 `cover`，前端映射时需统一转接为 `image`
- Admin 后台目前无物理删除商品功能，最重操作仅为强制下架（`status=2`）。因 `Product` 模型已引入 `SoftDeletes`，未来严禁在代码中随意物理删除商品，以保护历史订单数据完整性

---

## 2026-11-16

### Features
- **Admin 后台彻底重构**：拆分 14 个模块路由，抽离统一 `AdminPageLayout`、`DataTable`、`Pagination`、`StatusBadge` 共享组件；`AdminShell` 升级为 5 组折叠菜单（概览/交易/资产/AI/系统）+ 顶部面包屑（`84ecce2`）
- **仪表盘极客暗黑风**：纯 SVG 折线图、动态数字滚动、CRT 扫描线效果（`4361199` 基线）
- **核心模块真实数据对接**（零 Mock）：财务中心（充值流水/提现审批双 Tab、金额毫转元、驳回原因表单化）、用户列表、AI 供应商（编辑弹窗）、技能（上下架切换）、API Keys（吊销确认）、调用流水（真实消耗与耗时）（`84ecce2` `1e6b80b`）
- **后端 JSON API 补齐**：ai-providers / skills / api-keys / api-calls 四模块 7 条新路由，全部挂 `v1/admin` + `auth:sanctum`（`1e6b80b`）
- **双态商品与自动发货闭环**：`products` 表新增 `nature`（physical/virtual）、`quota`、`skill_id`；支付成功后自动分流——实物进入待发货，虚拟商品秒级自动发放额度并完成订单（`2b1ec65`）

### Security
- **后端 API 全面脱敏**：AI 供应商与 API Keys 输出 `masked_key`（sk-****后4位 / key_prefix+****），绝不返回明文密钥（`1e6b80b`）
- **密钥防覆盖**：apiUpdate 的 api_key 留空时保留原值，绝不盲目覆盖（`1e6b80b`）
- **前端路由守卫体系**：新增 `requireAuth`（13 个敏感路由 beforeLoad 强拦截）与 `requireAdmin`（/admin 全部子路由 + /source-export，登录 + is_admin 双重校验），彻底杜绝未登录看到后台骨架（`b93b5b2` `d16749c`）
- **AuthProvider 加固**：启动校验期间全屏 Loading 防骨架闪现 + 401 事件强制跳转登录页（携带 redirect 回跳参数）（`b93b5b2`）

### Refactor
- **CI Larastan 修复**：5 文件 PHPDoc 与闭包 use 修复，零业务逻辑改动，phpstan 0 errors（`a37c713`）
- **变异测试验证与清理**：infection 完成资金链路（Wallet/Order）变异测试后清理现场，不留 CI 负担（`f00d38d`）
- **移除历史遗留**：清理 QMuse 依赖及外链图床

### Quality
- 后端测试 224 → **233 passed / 4 skipped（790 断言）** 全绿
- 前端 `npm run typecheck` 0 errors + `npm run build` 通过
- GitHub Actions CI 流水线彻底转绿，连续多次通过

---

## 2026-11-13

### Features
- 完成 Admin 后台全量功能：技能配置中心 CRUD、API 调用流水审计、队列监控面板（`83e851f`）

### Documentation
- 同步技术债状态：所有 P0/P1 资金安全项已修复，架构债已更新（`f9bbba7`）
- 同步项目进度：224 测试、18 模块、Admin 功能完成（`cc63fcc`）
- 更新自动体检日志 Stage-1 结果（`523a5e9`）

---

## 2026-11-12

### Features
- 完成最后 4 个后端模块（Article、Browse、Comment、Message），200 测试全绿（`3eccd8b`）
- 完成 Admin 仪表盘真实数据绑定，全量测试通过（`31d7ea3`）

### Refactoring
- 解决 P0-2 技术债：统一测试充值走 WalletService，224 测试全绿（`52c5bc6`）
- 解决 P2 结构性技术债：强制命名空间级边界（`d8649ab`）
- 提交 P2 DTO 迁移和 System Provider 缺失文件（`4e65d80`）

### Chores
- 包含前端架构修复脚本并更新模块依赖（`5a7c932`）

---

## 2026-11-10

### Features
- 实现购物车和地址模块，修复 auth guard，186 测试通过（`4ef0aed`）
- 完成 40 个缺失 API 端点骨架，同步路由和文档，修复 404 回退（`4795862`）
- 添加 React SPA 入口（`3a571a7`）

### Bug Fixes
- 修复存储权限，更新 SPA 示例测试，186 测试全绿（`096a30b`）
- 修复前端所有 TypeScript 错误和依赖（`daa05ce`）
- 加固支付网关并配置 PHPUnit Mock 测试（`667c2c2`）

### Build
- 解决所有 TS 错误，修复依赖并构建生产资源（`4963757`）
- 同步前端构建配置、SPA 路由和 tsconfig（`dc42e3c`）

### Quality
- 100% 测试覆盖率，0 错误，准备 v1.0.0 发布（`13ebda0`）

---

## 2026-11-09

### Documentation
- 生成 API 文档（Blade 视图、静态资源、Postman 集合、OpenAPI 规范）（`3a92bde`）

### Quality
- 解决所有剩余 PHPStan 错误（0 errors）（`ced75dc`）
- 为多个模型添加 @property PHPDoc 注解（`9bc589f` `5be04a3` `1da929b` `98167d3` `d0880ff`）
- 收窄关联返回类型（AiModel::provider, ApiCall::user）（`01bf00c`）
- 标注 AiProvider api_key 为 string|null（`e947769`）

### Bug Fixes
- 修复 AI 模块空 api_key 防护（`47ed96b`）
