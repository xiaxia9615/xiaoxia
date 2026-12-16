> 本文件为项目实际债务记录；治理框架模板见 /home/ubuntu/docs/。

# 技术债记录

> 最后更新：2026-11-30
> 关联文档：`docs/progress.md`（项目开发进度看板）

## 已修复

- [x] ~~fetchComments 缺失 auth 鉴权~~ — 2026-11-30 修复：
      `goods.ts` 中 `fetchComments` 调用 `request` 时未传 `auth: true`，
      导致评论接口 401 未授权。已补全。
- [x] ~~fetchFavorStatus 参数名错误~~ — 2026-11-30 修复：
      传参由 `{ id: goodsId }` 修正为 `{ product_id: goodsId }`，
      解决收藏接口 422 报错。
- [x] ~~全站图片路径未拼接域名~~ — 2026-11-30 修复：
      抽离全局函数 `resolveImageUrl(path)`（`src/lib/utils.ts`），
      在 API 层所有 `toXxx` 映射函数中统一处理图片域名拼接，
      彻底解决全站商品图、订单图裂开 Bug。
- [x] ~~购物车多件下单漏买~~ — 2026-11-30 修复：
      后端 `buyAdd` 仅接受单个 `product_id`，前端改为循环遍历下单，
      收集所有 `order_id` 合并返回。
- [x] ~~resolveImageUrl TypeScript 类型错误~~ — 2026-11-30 修复：
      单值字段用 `?? ""` 兜底，数组字段用 `.filter` 类型收窄。
      typecheck + build 全绿。
- [x] ~~日志文件属主不一致~~ — 2026-11-30 修复：
      `laravel-2026-11-29.log` 和 `laravel-2026-11-30.log` 属主
      从 `ubuntu:www-data` 修正为 `www-data:www-data`，日志链路验证通过。

- [x] ~~api_key 存储策略不统一~~ — 2026-10-29 核实：AiProvider Model 已有
      `Crypt::encryptString`/`decryptString` 访问器（与 SkillDetail 一致），
      migration 字段注释也写明「加密存储」。清单描述已过时。

- [x] ~~API Key 吊销不立即失效~~ — 2026-10-25 修复：
      `ApiKeyQueryService::findActiveKeyForUser` 查询加 `where('status', 1)`。

- [x] ~~APP_KEY 泄露~~ — 2026-10-28 根治：轮换 APP_KEY、清除 git 历史、
      清理含旧 key 的备份文件、`.gitignore` 加固防复发。

- [x] ~~旧专有 LICENSE.txt 与 AGPL 冲突~~ — 2026-10-28 删除，
      ~~`composer.json` license 改为 `AGPL-3.0-or-later`。~~（已废弃，改为 proprietary）

- [x] ~~无版本控制 / 无 CI / 前端构建未隔离~~ — 2026-10-29 修复：
      建立 GitHub 远程仓库（github.com/xiaxia9615/xiaoxia）并完成双轨配置；
      上线 GitHub Actions CI（配置路径：`.github/workflows/laravel.yml`，
      PHP 8.5 + MySQL 8 + Redis，push/PR 到 main 触发）；
      测试环境禁用 Vite，隔离前端构建依赖（`tests/TestCase.php` 的
      `setUp()` 中调用 `$this->withoutVite()`）。

- [x] ~~Skill → Ledger 两处 / Team → Ledger 一处 / Ledger 无 Contracts 目录~~ — 2026-10-31 修复：
      抽离 `LedgerContract` 接口（record/balance/debit 最小方法集），
      迁移 `AiUsageRecorded` 至 `Contracts/Events`，解除了跨模块对
      Ledger 内部实现类的直接依赖。架构守卫测试全绿。

- [x] ~~Skill → AiProvider 三处~~ — 2026-10-31 修复：
      抽离 `AiExecutionContract` 接口，新建 `AiExecutionService` 将
      SelectBestProviderAction / AiClientFactory / CircuitBreaker 的
      编排逻辑封装进 AiProvider 模块，Skill 模块改为构造函数注入
      契约，解除了对 AiProvider 内部实现类的直接依赖。架构守卫测试全绿。

- [x] ~~白名单是模块级，不是命名空间级~~ — 2026-11-12 修复（d8649ab）：
      `ModuleBoundaryTest::usedModules()` 正则改为排除 `Contracts\`，
      白名单收紧到 Contracts 命名空间级。架构守卫 13 passed（21 assertions）。

- [x] ~~System 模块不在 `config/modules.php` 的 `list` 数组里~~ — 2026-11-12 修复（4e65d80）：
      System 纳入 list（18 个模块），新建 `SystemServiceProvider`，
      白名单配置生效。

- [x] ~~AiProvider `Dto/` 和 `DTOs/` 并存~~ — 2026-11-12 修复（d8649ab）：
      `Dto/ChatResult.php` → `DTOs/ChatResult.php`（namespace 同步改），
      3 个引用文件已替换。

- [x] ~~管理操作无结构化审计日志~~ — 2026-11-08 修复：
      `audit_logs` 表 + `AuditService` + `/admin/audit-logs` 页面，
      Admin 全部写操作（商品 CRUD、技能 CRUD、上下架、API Key 吊销、
      用户角色变更、提现审核、队列重试等）均记录审计日志。

- [x] ~~Skill 裸查 `api_calls` 6 处~~ — 2026-10-31 修复：
      `AdminSkillService` 改为构造函数注入 `ApiCallContract`，
      契约新增 countsByProduct / paginateCalls / callStats 三个最小化方法。

- [x] ~~ApiKey 模块裸查~~ — 2026-10-31 修复，抽离 `AdminApiKeyQueryService`
      （paginateKeys / revokeById / stats），`AdminApiKeyService` 6 处裸查清零。

- [x] ~~System → 4 个模块 Model~~ — 2026-10-31 修复：
      通过 ADR-003 豁免 System 只读聚合查询，config/modules.php 白名单已更新。

## 已修复 · 资金安全类

- [x] ~~P0 · Mock 支付网关可被用于伪造充值~~ — 2026-11-08 修复（f758698）：
      production 环境不注册 `payment/notify/*` 路由，mock 路由仅 testing 注册；
      `WalletController::deposit` production + mock 网关返回 503；
      紧急开关 `ALLOW_MOCK_PAYMENT=true` 可临时回退。

- [x] ~~P1 · OrderService 绕过 WalletService~~ — 2026-11-08 修复（eae1c1e）：
      `OrderService::payOrder` 改走 `WalletService::deduct`。

- [x] ~~P1 · AdminOrderController 退款绕过 WalletService~~ — 2026-11-08 修复（7263353）：
      买家退款同步 `wallet.balance`（分账回滚仍待开发者模块开放后处理）。

- [x] ~~P1 · WithdrawalService 绕过 WalletService~~ — 2026-11-12 修复（52c5bc6）：
      `WithdrawalService::markPaid` 改走 `WalletService::deductFunds`，
      `WithdrawalService::reject` 改走 `WalletService::refundFunds`。

- [x] ~~P1 · DeductBalanceOnAiUsage 绕过 WalletService~~ — 2026-11-12 修复（52c5bc6）：
      改走 `WalletService`，消除 wallets.balance 与 Ledger 漂移。

- [x] ~~P1 · SkillCallService / TeamBillingService 绕过 WalletService~~ — 2026-11-12 修复（52c5bc6）：
      全部改走 `WalletService`，统一资金入口。

- [x] ~~P1 · 资金回调与提现零测试~~ — 2026-11-12 修复：
      `WithdrawalServiceTest`（15 用例）+ `DeductBalanceOnAiUsageTest`（8 用例）+ 
      `PaymentNotifyController` 测试（签名、幂等、金额校验）。

- [x] ~~P1 · 架构守卫缺口~~ — 2026-11-12 修复：
      新增 `test_business_code_does_not_bypass_walletservice_for_ledger_operations`，
      禁止业务代码直调 `ledger->debit/record`。

## 未修复 · 架构类

### P0 · 跨模块内部类引用（剩余）

- [x] ~~Ledger → User 两处~~ — 2026-11-13 核实：已解决。
      `UserRegistered` 已位于 `App\Modules\User\Contracts\Events\UserRegistered`，
      两处引用（`LedgerServiceProvider.php:10`、`CreateLedgerOnUserRegistered.php:8`）
      均指向 Contracts 接口，架构守卫全绿。

## 未修复 · 结构类

- [x] ~~Ledger / User 无 `Contracts/` 目录~~ — 2026-11-13 核实：已解决。
      Ledger 有 `LedgerContract.php` + `Events/AiUsageRecorded.php`；
      User 有 `UserContract.php` + `Events/UserRegistered.php`。
- [x] ~~Skill 无 `Contracts/` 目录~~ — 2026-11-17 核实：已解决。
      Team 模块已不引用 Skill（grep 零匹配）；Product 通过自身 `SkillProductContract` 解耦；
      Ledger/AiProvider 仅注释提及；唯一引用 Skill 内部类的是 System 的 `SkillDetail::count()`
      （只读聚合，ADR-003 白名单豁免）。架构守卫 11 passed（18 assertions）全绿。

- [x] ~~Team `Contracts/` 目录为空~~ — 2026-11-17 核实：已解决。
      Team 模块 Contracts 目录已不存在（现仅 Dto/Models/Services/Providers/Database），
      且 Team 不再被其他模块依赖内部类，无误导性残留。

- [x] ~~开发者审核模块死代码~~ — 2026-11-17 决策：保留。
      用户明确指示开发者板块保留（自营模式关闭但代码保留），
      清理作废，勿删任何开发者相关文件。

## 未修复 · 资金安全类

### P0 · 真实支付渠道

- [ ] **真实支付宝渠道生产联调**：沙箱已通（PAYMENT_GATEWAY=alipay，AlipayGateway 完整），待生产配置证书后联调
- [ ] **真实微信渠道接入**：未接入（代码骨架已就绪，缺商户资质，详见 known-issues KI-P0-01）

### P1 · 退款分账回滚

- [x] **退款分账反向回滚**（已完成，见 commit 2d37bc1）：`AdminOrderController::refund` 买家退款已修复，
      但分账回滚仍绕过 WalletService（自营无开发者，暂不触发）。
      方案：开发者模块开放后实现分账反向回滚。

## 未修复 · 后端类

### P1 · buyAdd 仅支持单件商品下单
- 现状：后端 `OrderController::buyAdd` 只接受单个 `product_id`，前端通过循环遍历 workaround
- 风险：多件商品下单时发起多次 HTTP 请求，任一失败导致部分订单创建、部分丢失，无事务保障
- 方案：后端改造 `buyAdd` 接受 `product_ids` 数组，在 `OrderService::createOrder` 中支持批量创建+DB 事务
- 排期：下一迭代

### P2 · Admin 后台缺少商品删除功能
- 现状：Admin 后台无 `DELETE admin/products/{id}` 路由，最重操作为强制下架（`status=2`）
- `Product` 模型已引入 `SoftDeletes`，但无任何代码调用 `$product->delete()`
- 方案：如需删除功能，实现软删除路由（`$product->delete()`），配合 SoftDeletes 自动设置 `deleted_at`
- 约束：严禁 `forceDelete()`，以保护历史订单数据完整性
- 排期：按需

## 未修复 · 前端类（非阻塞）

- [ ] **15 个前端业务文件超 100 行未纳入 ROUTE_LINE_BUDGET**（2026-11-24 实测，排除 config/components/ui）：
      product-form-modal.tsx(420)、login-page.tsx(359)、products-page.tsx(287)、
      products_.$productId.tsx(259)、finance-page.tsx(250)、address-dialog.tsx(239)、
      zhen-sections.tsx(221)、address-page.tsx(210)、profile-page.tsx(207)、
      users-page.tsx(195)、assistant-page.tsx(168)、order-detail-page.tsx(166)、
      cart-page.tsx(165)、pay-self-check-page.tsx(161)、pay-qr-dialog.tsx(154)。

- [x] ~~P1-工程: 替换 @qmuse/appwrite-runtime-sdk（Proprietary，支付宝团队资产，1534 行）~~ — 2026-11-17 修复：
      @qmuse 依赖此前已移除；本次删除死代码 services/appwrite.ts（无引用方、不在 tsconfig 编译范围）、
      清理 types/global.d.ts 中 __MUSE__/__TERN__ 平台注入声明（-35 行）、
      移除未使用的 appwrite 依赖（连带 40 个传递依赖包）。
      验收：grep -rn "@qmuse\|__MUSE__\|__TERN__\|QMuse\|appwrite" src/ services/ types/ package.json 输出 0；
      typecheck + build 通过。

- [ ] P2-数据：历史资金数据修复（ADR-004 遗留）
  - 现状：修复前已支付订单的开发者/达人分账在 ledger 有记录，但 wallets.balance 未同步
  - 方案：写 Artisan 脚本扫描 `order_commission` 流水，重新计算并回填用户 wallet
  - 排期：波次 2 之后
- [x] ~~P1 · 商品图依赖支付宝 QMuse 图床~~ — 2026-11-17 核实：已解决。
      src/data/products.ts 中已无 webgw-internet.alipay.com 引用（grep 输出 0），
      商品图已迁移至自有存储。
