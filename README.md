# 嗣夏 · Xiaoxia

> 一个 Laravel 13 + React 19 的全栈项目：内容展示、商品目录、复式记账、支付回调、AI 技能计费。
>
> ⚠️ **当前状态：内容展示模式** —— 交易/支付/充值/技能计费入口已关闭（合规降级，仅 ICP 备案无经营性 ICP/EDI 许可证）。代码完整保留，有资质后改环境变量即可恢复。

[![在线地址](https://img.shields.io/badge/在线-xiaoxia.ren-2ea44f?style=flat-square)](https://xiaoxia.ren)
[![PHP](https://img.shields.io/badge/PHP-8.5-777bb4?style=flat-square)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13.46-ff2d20?style=flat-square)](https://laravel.com/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square)](https://react.dev/)
[![Tests](https://img.shields.io/badge/tests-271%20passed-brightgreen?style=flat-square)](#质量保障)
[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue?style=flat-square)](./LICENSE)

**在线访问：** https://xiaoxia.ren

---

## 这是什么

嗣夏是一个**个人开发的全栈项目**，代码覆盖从内容浏览、商品下单、余额扣费到支付回调、复式记账、售后对账的完整链路。

> ⚠️ **交易功能当前已关闭**（`TRADING_ENABLED=false`）：支付、充值、下单、技能计费入口返回 403。站点只做**内容展示**。

后端用 Laravel 13 的**模块化单体**组织业务，前端用 React 19 + TypeScript + TanStack Router 构建 SPA，交易与资金部分采用**复式记账**保证账实一致。

> 📌 项目仍在持续开发中，部分功能（如微信支付、积分明细）尚未接入，详见 [已知问题](./docs/known-issues.md)。

---

## 已实现功能

### 用户体系
- ✅ 注册 / 登录（Sanctum Token 为主认证；UID 签名为备选兼容层，当前 APP_KEY 未配置故未启用）
- ✅ 地址管理、浏览历史、收藏
- 🚧 个人中心（页面已建，改密 / 资料提交逻辑待完善）
- ✅ 消息中心、未读数

### 商品与内容
- ✅ 商品列表 / 详情 / 分类（API 驱动）
- ✅ 文章列表 / 详情 / 分类
- ✅ 商品评论、搜索与筛选

### 交易链路（🚧 当前已关闭，代码完整）
- ✅ 购物车（增删改查）
- 🚧 结算预览 → 提交订单 → 发起支付
- 🚧 支付宝支付接入（`yansongda/pay` ^3.7）
- 🚧 支付回调闭环 + 5 分钟兜底对账
- ✅ 订单状态机（8 种状态流转）
- 🚧 订单取消 / 售后申请

### 资金与记账（🚧 交易关闭时相关操作不可达）
- 🚧 钱包余额（毫单位精度）
- ✅ **复式记账**：每笔资金流动产生借贷成对分录
- ✅ 平台收款 + 手续费分录
- 🚧 冻结 / 解冻 / 退款完整链路
- 🚧 提现审批流（申请 → 审批 → 打款 / 拒绝）
- ✅ 账本与钱包余额同步校验

### 技能服务与 AI（🚧 计费调用已关闭，展示保留）
- ✅ 技能商品发布 / 审核 / 上下架
- 🚧 技能调用计费（按次扣费，幂等保护）
- ✅ AI Provider 智能路由（最低成本优先 + 熔断 + 故障转移）

### 分销
- ✅ 分销员绑定与订单佣金

### 团队（后端就绪，前端待接入）
- 🚧 团队账户与成员管理（后端 API + 测试已就绪，前端页面未接入）
- 🚧 团队计费（审计留痕，同上）

### 管理后台（16 个页面）
- ✅ 仪表盘 / 用户管理 / 订单管理 / 商品管理 / 分类管理
- ✅ 财务审批 / 提现审核 / 钱包管理 / 账本查看
- ✅ 技能审核 / AI Provider 管理 / API 调用记录 / API Key 管理
- ✅ 队列监控 / 系统状态 / 支付自检工具
- ✅ 权限分层（普通管理员 / 财务管理员 / 超级管理员）

---

## 技术栈

### 后端
| 项 | 版本 / 说明 |
|---|---|
| **PHP** | 8.5 |
| **Laravel** | 13.46 |
| **数据库** | MySQL 8 |
| **缓存** | Redis |
| **认证** | Sanctum Token 为主；UID 签名为备选层（当前未启用） |
| **支付** | yansongda/pay ^3.7 |
| **静态分析** | PHPStan + Larastan |
| **测试** | PHPUnit 12 + Paratest |

### 前端
| 项 | 版本 / 说明 |
|---|---|
| **React** | 19 |
| **TypeScript** | 6.x（strict） |
| **构建** | Vite 8 |
| **路由** | TanStack Router（文件路由） |
| **数据请求** | TanStack Query |
| **UI** | Radix UI + Tailwind CSS |
| **表单** | React Hook Form + Zod |
| **测试** | Vitest + Testing Library |
| **国际化** | i18next（中 / 英） |

### 工程化
- **CI**：GitHub Actions（后端 + 前端 + 覆盖率阈值）
- **架构治理**：`check-architecture.mjs`
- **安全**：secretlint 密钥扫描

---

## 系统架构

### 模块化单体

```
app/Modules/
├── Order/         订单
├── Wallet/        钱包
├── Ledger/        复式记账
├── Product/       商品
├── Team/          团队
├── Skill/         技能服务
├── AiProvider/    AI 供应商
└── Distributor/   分销
```

模块间通过 **Contracts** 通信，禁止直接引用内部类或裸表，由架构测试 `ModuleBoundaryTest` 强制执行。

### 复式记账

所有资金流动通过 `WalletService` / `LedgerService`，每笔生成成对分录（credit / debit），任何时刻 `Σ(credit) = Σ(debit)`，由 `LedgerServiceTest` 持续校验。

### 认证体系

- **Sanctum Token**：管理后台、长期登录
- **UID 签名**：备选兼容层，HMAC-SHA256，当前未启用

---

## 快速开始

### 环境要求

- PHP **8.5+**、Composer
- Node.js **20+**
- MySQL 8 / Redis

### 一键初始化

```bash
composer setup
```

### 手动启动

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan migrate
npm run build
php artisan serve
```

前端开发：`npm run dev`

---

## 常用命令

### 后端
```bash
composer check          # Pint + PHPStan + PHPUnit
composer test           # PHPUnit
composer analyse        # PHPStan
composer format:test    # Pint
```

### 前端
```bash
npm run dev             # Vite 开发
npm run build           # 生产构建
npm run typecheck       # tsc --noEmit
npm run lint            # ESLint
npm run test:coverage   # Vitest
npm run verify          # typecheck + arch:check

```
### 文档自检
```bash
./scripts/doc-sync-check.sh   # 核对 progress/README 的测试数、模块数、路由数是否与实际一致
```

---

## 项目结构

```
app/Modules/       业务模块
app/Http/          HTTP 层
config/            配置
database/          迁移
docs/              项目文档
public/build/      前端构建产物
resources/         Laravel 视图、AI 审查技能
routes/            路由
src/               前端 React + TypeScript
tests/             后端测试
scripts/           工具脚本
```

---

## 质量保障

| 门禁 | 结果 |
|---|---|
| 后端测试 | 268 passed / 935 assertions |
| 后端静态分析 | PHPStan Level 5 · 0 error |
| 前端类型检查 | tsc --noEmit · 0 error |
| 前端架构检查 | 通过 |
| 前端构建 | Vite 成功 |
| CI 覆盖率阈值 | 后端 ≥ 35% |

---

## 文档索引

| 文档 | 内容 |
|---|---|
| [使用说明书](./docs/使用说明书.md) | 商家 + 用户操作指南 |
| [已知问题](./docs/known-issues.md) | 未修复问题清单 |
| [技术债](./docs/tech-debt.md) | 已修复 / 未修复技术债 |
| [进度看板](./docs/progress.md) | 功能进度 |
| [运维手册](./docs/ops.md) | 部署、备份、回滚 |
| [ADR](./docs/adr/) | 架构决策记录 |

---

## 部署

- 域名：https://xiaoxia.ren
- Nginx + PHP-FPM 8.5 + MySQL 8 + Redis
- SSL：Let's Encrypt
- 支付回调：`POST /api/v1/payment/notify/alipay`

详见 [docs/ops.md](./docs/ops.md)。

---

## 许可证

本项目基于 [AGPL-3.0-or-later](./LICENSE) 开源。

你可以自由使用、修改、分发本软件；如果你通过网络向他人提供服务（SaaS），必须开源你的修改。

商业授权（如不希望遵守 AGPL）请联系项目所有者。

---

## 备注

- 项目持续开发中
- 当前重点：核心交易链路、支付对账、账本一致性
- 金额单位：**毫（1 元 = 1000 毫）**
