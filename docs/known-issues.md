# 已知问题清单

> 最后更新：2026-12-16 | 关联文档：`docs/progress.md`、`docs/tech-debt.md`
> 本文档只记录**当前未修复**的问题；已修复项请查 `docs/tech-debt.md` 的「已修复」章节，避免同一问题两处描述不一致。

## 使用说明

- **编号规则**：`KI-{级别}-{序号}`；临时项用 `KI-TMP-`，文档一致性问题用 `KI-DOC-`
- **级别定义**
  - `P0` 上线阻断：不修复则不能对外发布，或会直接造成资损
  - `P1` 影响可用性与数据正确性：核心链路存在缺口或数据不可回溯
  - `P2` 技术债与体验：不阻断发布，但持续抬升维护成本
- **状态取值**：`待处理` / `进行中` / `待验证` / `已排期` / `不处理（附理由）`
- **证据锚点要求**：必须是仓库内可直接定位的文件路径、行号或提交号；不得写「据记忆」「大概」

---

## 一、P0 上线阻断

### KI-P0-01 真实微信支付渠道未接入

| 项 | 内容 |
|---|---|
| 现象 | `WechatPayGateway.php` 仅有骨架实现，未接真实商户接口；`docs/progress.md` 支付回调路由已含 `v1/payment/notify/wechat`，但渠道未打通 |
| 影响 | 选择微信支付的用户无法完成付款；若前端入口未置灰，用户点击后会静默失败，产生客诉 |
| 证据 | `docs/progress.md` P0 段「真实微信支付渠道接入（`WechatPayGateway.php` 骨架已存在，需商户资质）」未勾选 |
| 状态 | `待处理`（外部依赖：微信商户资质） |
| 建议 | 拿到资质前，前端微信支付入口显式置灰并给出文案，禁止静默失败；资质到位后按支付宝通道同样的工厂模式接入 |

### KI-P0-02 退款分账回滚未实现

| 项 | 内容 |
|---|---|
| 现象 | 买家退款已修复（`AdminOrderController::refund`，commit `2d37bc1`），但分账反向回滚仍绕过 `WalletService` |
| 影响 | 一旦开放开发者分账，退款时会出现「钱退了但分账未撤回」，造成资金差额 |
| 证据 | `docs/tech-debt.md` 「P1 · 退款分账回滚」条目 |
| 状态 | `待处理`（自营模式无开发者，当前不触发） |
| 建议 | 开放开发者模块时同步实现，并强制走 `WalletService`；补一条架构测试防绕过 |

### KI-P0-03 历史资金数据未回填

| 项 | 内容 |
|---|---|
| 现象 | ADR-004 遗留：修复前已支付订单的开发者/达人分账在 `ledger_entries` 有记录，但 `wallets.balance` 未同步 |
| 影响 | 账实不一致，用户余额可能少于应得，属资损风险 |
| 证据 | `docs/tech-debt.md` 「P2-数据：历史资金数据修复（ADR-004 遗留）」；`docs/adr/ADR-004-refund-wallet-consistency.md` |
| 状态 | `已解决 2026-12-14`（ledger:audit 排查无差异 + 定期审计） |
| 建议 | 先写**只读**对账脚本，产出差异报表人工复核，确认后再执行写入；严禁直接跑回填脚本 |

---

### KI-P0-04 鉴权签名使用两把不一致的密钥（潜在灾难，当前为死代码）

| 项 | 内容 |
|---|---|
| 现象 | 后端 `UidAuth.php:88` 用 `config('app.key')`（Laravel APP_KEY）做 HMAC 验签；前端 `src/lib/api/request.ts:15` 却读 `VITE_APP_KEY` 生成签名。两者**不是同一把密钥** |
| 当前状态 | `.env` 中 `VITE_APP_KEY` 不存在（grep 计数 0），前端 `APP_KEY` 恒为空串，`if (uid && APP_KEY)` 恒假，该分支从未执行；`public/build` 中检索 APP_KEY 前 6 位命中 0 个文件，密钥未被打包 |
| 风险 | 若为使该分支生效而设置 `VITE_APP_KEY = APP_KEY`，APP_KEY 会被 Vite 内联进前端产物公开发布，可解密 `AiProvider.api_key` 并伪造任意 uid 签名冒充用户；若只设 `VITE_APP_KEY` 而不等于 APP_KEY，则签名必然失败，6 个挂 `uid.auth` 的模块路由组全部 401 |
| 证据 | `app/Http/Middleware/UidAuth.php:88`、`src/lib/api/request.ts:15,142-147`、`.env` 无该键、`public/build` 无命中 |
| 状态 | `不处理`（死代码已确认，保持 VITE_APP_KEY 不配置即可） |
| 建议 | 废弃前端持有签名密钥的做法，改由后端签发短时 ticket。若必须保留，签名密钥须独立于 APP_KEY，并在 `.env.example` 注明此值绝不可等于 APP_KEY |

---

## 二、P1 影响可用性与数据正确性

### ~~KI-P1-01 buyAdd 仅支持单件下单，多件靠前端循环~~（✅ 已解决 2026-12-16：orders.quantity 字段 + 数量支持，购物车临时限制单件）

| 项 | 内容 |
|---|---|
| 现象 | 后端 `OrderController::buyAdd` 只接受单个 `product_id`，前端改为循环遍历下单并合并 `order_id` |
| 影响 | 多件下单会发起多次 HTTP 请求，任一失败导致部分订单创建、部分丢失，**无事务保障** |
| 证据 | `docs/tech-debt.md` 「P1 · buyAdd 仅支持单件商品下单」 |
| 状态 | `已解决 2026-12-16` |
| 建议 | 后端改 `buyAdd` 接受 `product_ids` 数组，`OrderService::createOrder` 内批量创建 + DB 事务 |

### ~~KI-P1-02 个人资料编辑与改密提交逻辑为空实现~~（✅ 已排查：前后端逻辑均已完整实现，此前为误判）

| 项 | 内容 |
|---|---|
| 现象 | `src/features/account/use-profile-forms.ts` 中 `onSubmitProfile` / `onSubmitPassword` 为空实现，受 `AUTH_FEATURES` 开关控制；后端对应 API 亦未对接 |
| 影响 | 用户无法修改资料与密码，属基础账号功能缺失 |
| 证据 | `docs/progress.md` 「个人资料功能」三项均未勾选；`src/features/account/use-profile-forms.ts` |
| 状态 | `已解决 2026-12-16`（前后端逻辑已确认完整，此前为误判） |
| 建议 | 明确是「本期不做」还是「漏做」；若不做，前端对应入口应隐藏而非留空壳 |

### ~~KI-P1-03 重置密码弹窗为空实现~~（✅ 已解决 2026-12-16：发码接口 + 弹窗表单 + 5 个测试）

| 项 | 内容 |
|---|---|
| 现象 | `src/features/account/reset-password-dialog.tsx` 重置密码功能未实现 |
| 影响 | 用户忘记密码后无自助找回路径 |
| 证据 | `docs/progress.md` 「`reset-password-dialog.tsx` 重置密码功能为空实现」 |
| 状态 | `已解决 2026-12-16` |
| 建议 | 与 KI-P1-02 合并为一个「账号自助服务」需求批次处理 |

### ~~KI-P1-04 五个后端模块零测试覆盖~~（✅ 已解决 2026-12-16：Aftersale / ApiKey / Favor / Goods 已补测试；System 为运维监控类，health 依赖 systemctl 不适合单测，不纳入强制范围）

| 项 | 内容 |
|---|---|
| 现象 | `Aftersale`、`Favor`、`Goods`、`System` 四个模块无任何测试文件 |
| 影响 | 改动无回归防线；其中 `Aftersale`（售后）与 `Favor`（收藏）属用户可见链路 |
| 证据 | 本次实测 `tests/` 按模块统计：Aftersale 0、Favor 0、Goods 0、System 0；当前总覆盖率 45.5% |
| 状态 | `已解决 2026-12-16` |
| 建议 | 每模块先补 3 个最小用例（正常路径 + 边界 + 越权），再谈覆盖率 |

### ~~KI-P1-05 部署与回滚未标准化~~（✅ 已解决 2026-12-23：新增 `DEPLOY.md` + `scripts/rollback.sh`）

| 项 | 内容 |
|---|---|
| 现象 | 仓库根目录无 `Dockerfile`、无 `docker-compose.yml`、无 `deploy.sh`；`scripts/deploy-check.sh` 仅 386 字节，是检查脚本而非部署脚本；无回滚文档 |
| 影响 | 发布动作依赖个人经验；版本出问题时无法在可预期时间内回退 |
| 证据 | 根目录 `ls` 无上述文件；`docs/ops.md` 覆盖后台与金额约定，但无部署与回滚章节 |
| 状态 | `已解决 2026-12-23`（`DEPLOY.md` + `scripts/rollback.sh`） |
| 建议 | 写 30 行 `DEPLOY.md`（拉码 / composer install / migrate / build / 重载 fpm / 探针验证 / 回滚命令），回滚做成可执行脚本 |

### KI-P1-06 备份可恢复性未经演练

| 项 | 内容 |
|---|---|
| 现象 | 有 `scripts/db-backup.sh` 与后台备份列表页，但无任何一次恢复演练记录 |
| 影响 | 「有备份」不等于「能恢复」；真故障时备份可能不可用 |
| 证据 | `docs/health-log.md`（本地自动体检流水，已被 `.gitignore` 忽略）全为体检记录；仓库内无恢复演练记录 |
| 状态 | `待处理` |
| 建议 | 在测试库做一次完整恢复演练，把时间、耗时、校验结果写入 `docs/ops.md` 的恢复演练章节（或新建 `docs/drill-log.md` 并入库）；`docs/health-log.md` 只存自动体检流水，不入库 |

---

### KI-P1-07 Admin 接口零限流

| 项 | 内容 |
|---|---|
| 现象 | `routes/api.php` 中 40 余个 `admin/*` 路由均未挂 throttle |
| 对比 | 登录、注册、短信、技能网关均已配置 `throttle.user_or_ip:*` |
| 影响 | 管理员 token 一旦泄露，攻击者可无限次调用 `admin/orders/export`、`admin/users/{id}/roles` 等高价值接口批量拉取数据或反复尝试越权 |
| 证据 | `grep admin routes/api.php` 后统计 throttle 命中数为 0 |
| 状态 | `已解决 2026-12-16`（throttle.user_or_ip:admin_per_minute + AdminRateLimitTest） |
| 建议 | 在 `Route::middleware('admin')` 组外层统一挂 `throttle.admin_api`（如 120/分钟），导出类接口单独收紧 |

---

## 三、P2 技术债与体验

### KI-P2-01 前端超大文件未拆分（已收口 3 个，剩余若干）

| 项 | 内容 |
|---|---|
| 现象 | 2026-11-24 实测 15 个前端业务文件超 100 行，`docs/tech-debt.md` 记录其中 Top 3 已在更早批次拆分 |
| 影响 | 单文件职责过多，阅读与改动成本高 |
| 证据 | `docs/tech-debt.md`「15 个前端业务文件超 100 行未纳入 ROUTE_LINE_BUDGET」，其中 `product-form-modal.tsx(420)`、`login-page.tsx(359)`、`finance-page.tsx(250)` 仍超预算 |
| 状态 | `进行中`（2026-12-05 已完成 3 个路由拆分，见 KI-TMP-01） |
| 建议 | 按「路由 > 页面组件 > 弹窗」顺序推进；拆分后立即纳入 `ROUTE_LINE_BUDGET`，防止回流 |

### KI-P2-02 跨模块裸表访问待收敛

| 项 | 内容 |
|---|---|
| 现象 | 跨模块裸表访问共 34 处（Ledger 17 / Skill 4 / Team 3 / System 2 / 其余 4）（原记录见已归档的 2026-11-14 排查报告） |
| 影响 | 跨模块耦合，改动一处可能影响多个模块 |
| 证据 | 架构测试 `ModuleBoundaryTest` 允许的裸表白名单（`tests/Architecture/ModuleBoundaryTest.php`） |
| 状态 | `待处理` |
| 建议 | 只读统计查询先包 QueryService；写操作暂缓，避免引入新风险 |

### KI-P2-03 Admin 后台缺少商品删除路由

| 项 | 内容 |
|---|---|
| 现象 | 无 `DELETE admin/products/{id}`，最重操作为强制下架（`status=2`）；`Product` 已引入 `SoftDeletes` 但无调用方 |
| 影响 | 脏数据无法清理，只能下架堆着 |
| 证据 | `docs/tech-debt.md`「P2 · Admin 后台缺少商品删除功能」 |
| 状态 | `待处理`（按需） |
| 建议 | 若实现，只允许软删除；**严禁** `forceDelete()`，以保护历史订单数据完整性 |

### KI-P2-04 ESLint 唯一告警未消除

| 项 | 内容 |
|---|---|
| 现象 | `react-hooks/incompatible-library`，位置为某表单组件的 `const nature = form.watch("nature")`，属 React Hook Form 的 `watch()` 无法安全 memoize |
| 影响 | 目前 0 error，但会阻碍把 lint 提升为严格门禁 |
| 证据 | 本次实测 `npx eslint .` 输出 `1 problem (0 errors, 1 warning)` |
| 状态 | `已解决 2026-12-13`（useMemo 解构依赖，ESLint 0 warning） |
| 建议 | 改用 `useWatch` 或 `getValues` + 订阅，消除告警后把 lint 设为 CI 阻断项 |

### KI-P2-06 前端路由层测试薄弱

| 项 | 内容 |
|---|---|
| 现象 | 27 个路由仅 7 个测试文件 / 48 个用例，覆盖集中在 `lib`、`features/account`、`catalog`、`checkout` 的 hook 层，路由层几乎无组件测试 |
| 影响 | 页面级改动无回归防线 |
| 证据 | 本次实测 `find src -name '*.test.ts*'` 计数 7；`vitest run` 48 passed |
| 状态 | `待处理` |
| 建议 | 优先覆盖商品详情、购物车、结算三条主链路 |

### ~~KI-P2-07 progress.md 数据漂移~~（✅ 已解决 2026-12-12：README 已重写，progress.md 测试基线与 HEAD 已更新）

| 项 | 内容 |
|---|---|
| 现象 | `docs/progress.md` 记录『224 passed』而实测 229 passed，HEAD 记录已过期 |
| 影响 | 新人接手成本高；看板失真会导致对进度判断偏差 |
| 证据 | `docs/progress.md` 第 6 行测试基线与第 14 行 Git HEAD |
| 状态 | `已解决 2026-12-12` |
| 建议 | progress 每次发布只改数字与 HEAD 两处，成本极低 |

### KI-P2-08 未接 Octane 与 ADR 编号不统一

| 项 | 内容 |
|---|---|
| 现象 | `composer.json` 无 `laravel/octane`；`docs/adr/` 仅 3 篇，且前缀存在 `0001-` / `003-` / `ADR-004-` 三种写法 |
| 影响 | 性能优化无基线参考；ADR 无法判断是否覆盖关键决策 |
| 证据 | `grep octane composer.json` 无结果；`ls docs/adr` 输出 3 个文件名 |
| 状态 | `不处理（Octane，需压测后再决定）` / `已解决（ADR，2026-12-16）` |
| 建议 | Octane 需先有压测数据再决定，不达标则记录「不引入」理由；ADR 统一编号并补模块化单体、资金唯一入口、幂等策略三篇 |

---

### KI-P2-09 队列常驻但无任何任务来源

| 项 | 内容 |
|---|---|
| 现象 | `QUEUE_CONNECTION=redis`，worker 常驻 1 进程（约 67MB），`worker.log` 每小时写一次 `Maximum run time exceeded` |
| 反证 | 全仓 `implements ShouldQueue` 与 `extends Job` 均为 0；`dispatch(`（排除 `Event::dispatch`）为 0；`redis-cli LLEN queues:default` 为 0；`failed_jobs` 记录数 0；`app/Jobs` 目录不存在 |
| 影响 | 占位进程常驻占用内存，并每小时无意义重启写日志；这也是内存与 swap 偏高却查不到具体元凶的原因之一 |
| 证据 | 上述四项计数与进程实测 |
| 状态 | `待处理` |
| 建议 | 短期无异步需求则停用 worker 释放内存；若计划做支付对账、报表导出等异步任务，再正式引入 Job 类 |

## 四、本轮改动待验证 / 待提交（临时项，闭环后删除）

### ~~KI-TMP-01 路由拆分 9 个文件尚未提交~~（✅ 已解决 2026-12-12：routes/ 已收敛为 api.php / console.php / web.php）

| 项 | 内容 |
|---|---|
| 现象 | 2026-12-05 完成 3 个超预算路由拆分，产出 6 个新组件 + 3 个路由改写，均在工作区未提交 |
| 影响 | 未进入版本库即等于未完成；若终端会话丢失改动可能遗失 |
| 证据 | `git status --short` 显示 `M src/routes/favorites.tsx`、`M src/routes/products.tsx`、`M src/routes/products_.$productId.tsx`，以及 `?? favorites-grid.tsx`、`?? product-breadcrumb.tsx`、`?? product-filters.tsx`、`?? product-gallery.tsx`、`?? product-grid.tsx`、`?? product-purchase-panel.tsx` |
| 已完成验证 | `npm run typecheck` 通过；三个路由行数由 101 / 143 / 227 降至 53 / 84 / 85 |
| 状态 | `待提交` |
| 待办 | 提交并推送 origin + gitee；CI 转绿后**删除本条**；同时把 3 个路由纳入 `ROUTE_LINE_BUDGET` |

---

## 五、文档一致性问题（需核实后修正）

### KI-DOC-01 tech-debt 称「仅 Mock 网关」与实际配置不符

| 项 | 内容 |
|---|---|
| 现象 | `docs/tech-debt.md`「未修复 · 资金安全类 P0」写「当前仅 Mock 网关，production 环境支付不可用」 |
| 反证 | 实测 `.env` 为 `PAYMENT_GATEWAY=alipay`、`ALLOW_MOCK_PAYMENT=false`；`PaymentGatewayFactory` 支持 `payment.gateway.{channel}` 覆盖，`AlipayGateway` 存在且 `docs/ops.md` 有毫→元的换算约定；`README.md` 称「支付宝支付接入（沙箱测试完毕）」 |
| 判断 | 支付宝真实通道**已接入（沙箱）**，该条描述已滞后；微信通道确实未接（见 KI-P0-01） |
| 状态 | `已解决 2026-12-16`（tech-debt 拆为支付宝沙箱已通 / 微信未接两条） |
| 建议 | 拆为两条：「支付宝：沙箱已通，待生产联调」「微信：未接入」，避免用一条过时描述掩盖真实状态 |

### KI-DOC-02 progress 看板数据漂移

| 项 | 内容 |
|---|---|
| 现象 | 测试基线、HEAD、模块数三处与实际不一致 |
| 证据 | 看板记 168 passed / `aaf3159`；实测 223 passed / `7701d50`；看板记 21 目录 18 注册，实测 23 个模块目录 |
| 状态 | `已解决 2026-12-16`（progress 数据已同步：268 passed / 06869bd / 2026-12-16） |
| 建议 | 每次发布只更新这三处数字，成本 1 分钟，收益是看板可信 |

---

## 六、Go-Live 上线检查清单

上线前逐项打勾，任一项未过**禁止发布**。

### 6.1 资金与支付

- [ ] 支付宝生产通道联调通过，并留存一笔真实小额订单的成功截图与回调日志
- [ ] 微信支付入口已置灰或有明确文案（若渠道未接入）
- [ ] `ALLOW_MOCK_PAYMENT` 确认为 `false`（production）
- [ ] mock 支付路由在 production 未注册
- [ ] 支付回调幂等验证：同一 `request_id` 重复通知只扣一次
- [ ] 历史资金对账报表已出，差异数为 0 或已人工确认

### 6.2 数据与备份

- [ ] 上线前手动全量备份一次，并记录备份文件名
- [ ] 备份恢复演练已完成，恢复耗时与校验结果已记录
- [ ] 迁移脚本已在预发环境跑通，无回滚需求或已备回滚脚本

### 6.3 质量门禁

- [ ] `php artisan test` 全绿（当前基线 223 passed / 805 assertions）
- [ ] 覆盖率不低于 35%（当前 45.5%）
- [ ] Larastan 0 errors
- [ ] Pint 0 issues
- [ ] `npm run typecheck` 0 报错
- [ ] `npm run arch:check` 通过
- [ ] `npm audit` 与 `composer audit` 均无 high / critical
- [ ] CI 最近一次运行 success

### 6.4 配置与安全

- [ ] `APP_DEBUG=false`
- [ ] `APP_KEY` 为生产独立值，非仓库内任何历史值
- [ ] `.env` 不在版本库内
- [ ] API 限流生效（登录 `throttle:5,1`）
- [ ] 管理员账号 `is_admin=1` 已设置且密码非弱口令

### 6.5 运维就绪

- [ ] nginx / php-fpm / mysql / redis 全部 active
- [ ] 队列 worker 运行中，`--max-time` 自愈正常
- [ ] 磁盘使用率低于 80%，inode 低于 80%
- [ ] 健康检查脚本可执行且退出码 0
- [ ] 告警通道（邮件）已验证可送达
- [ ] 回滚方案已文档化，且有人知道怎么执行

### 6.6 文档与交接

- [ ] `README.md` 含架构说明与接口文档入口
- [ ] `DEPLOY.md` 已存在
- [ ] 已知问题清单（本文档）无未闭环的 P0
- [ ] 上线范围与不做的功能已与需求方书面确认

---

## 七、统计与维护

| 级别 | 数量 | 说明 |
|---|---:|---|
| P0 | 4 | 3 项资金支付类 + 1 项鉴权密钥设计陷阱 |
| P1 | 7 | 含 2 项账号功能空实现、1 项多件下单无事务、1 项 Admin 零限流 |
| P2 | 8 | 编号 01-09，其中 05 已证伪作废，实际有效 8 条 |
| 临时项 | 1 | 路由拆分待提交，闭环后删除 |
| 文档一致性 | 2 | 需先核实再改文案 |

**维护约定**

1. 新问题只往本文档加，不在 `tech-debt.md` 重复记录；`tech-debt.md` 保持「已修复」的历史归档职责
2. 问题修复后不删除，改为在标题前加 `~~删除线~~` 并补一行「修复于 commit xxx」，保留可追溯性
3. 每次发布前过一遍第六节检查清单，未过的项必须在发布说明中写明风险与补偿措施
