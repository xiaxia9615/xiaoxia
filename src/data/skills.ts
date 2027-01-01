export interface SkillShowcaseItem {
  id: string;
  name: string;
  nameEn: string;
  summary: string;
  highlights: string[];
  priceLabel: string;
  status: "paid" | "free";
  tradeNote?: string;
  primaryAction: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
}

export const SKILL_SHOWCASE: SkillShowcaseItem[] = [
  {
    id: "payment-consistency-audit",
    name: "支付回调与资金一致性审查",
    nameEn: "Payment Callback & Money Consistency Audit",
    summary:
      "审查任意语言/框架的支付接入与资金链路：回调验签、幂等、金额精度、账本对账。输出 JSON，可进 CI 门禁（退出码 0/1/2）。",
    highlights: [
      "回调验签绕过 / 重放 / 金额篡改 / Mock 网关泄漏",
      "幂等缺失 / 并发 / 状态机非法流转",
      "金额精度（分元混用、浮点、舍入）",
      "复式记账 / 余额同步 / 分账回滚 / 兜底对账",
    ],
    priceLabel: "¥29 买断",
    status: "paid",
    tradeNote: "暂未开放购买，仅展示技能说明；免费开源款见 Gitee。",
    primaryAction: {
      label: "暂未开放购买（仅展示）",
      href: "/skills",
    },
  },
  {
    id: "laravel-bug-style-review",
    name: "Laravel 13 代码审查",
    nameEn: "Laravel 13 Bug & Style Review",
    summary:
      "审查 Laravel 13 代码中的运行时 Bug、安全漏洞与写法规范，覆盖 SQL 注入、批量赋值、授权缺失、N+1、支付回调验签绕过等。",
    highlights: [
      "Bug 清单 + 写法规范清单",
      "修复示例与门禁模式",
      "适合 CI 门禁、代码评审、上线前自查",
    ],
    priceLabel: "免费开源",
    status: "free",
    primaryAction: {
      label: "查看 Gitee 仓库",
      href: "https://gitee.com/yang-satan-satan/laravel-bug-style-review",
    },
  },
];
