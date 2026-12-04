import { request } from "./request";

/**
 * 钱包模块 API。
 *
 * 金额单位：毫（1 元 = 1000 毫），与后端 wallets.balance 及 orders.amount 口径一致，
 * 展示请使用 formatMilliAmount（÷1000）。
 */

/** 钱包余额快照。 */
export interface WalletBalance {
  balance: number;
  frozen_balance: number;
}

/** 充值订单创建结果。 */
export interface WalletDepositResult {
  order_no: string;
  pay_params: Record<string, unknown>;
}

function toAmount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function toWalletBalance(raw: Record<string, unknown>): WalletBalance {
  return {
    balance: toAmount(raw.balance),
    frozen_balance: toAmount(raw.frozen_balance),
  };
}

/** 查询钱包余额。GET /v1/wallet */
export async function fetchWalletBalance(): Promise<WalletBalance> {
  const data = await request<Record<string, unknown>>("/v1/wallet", { auth: true });
  return toWalletBalance(data);
}

/**
 * 创建充值订单。POST /v1/wallet/deposit
 *
 * @param amount 充值金额（毫）
 */
export async function walletDeposit(amount: number): Promise<WalletDepositResult> {
  const data = await request<Record<string, unknown>>("/v1/wallet/deposit", {
    method: "POST",
    body: { amount },
    auth: true,
  });
  return {
    order_no: String(data.order_no ?? ""),
    pay_params:
      data.pay_params && typeof data.pay_params === "object"
        ? (data.pay_params as Record<string, unknown>)
        : {},
  };
}

/**
 * 冻结资金（可用余额 -> 冻结余额）。POST /v1/wallet/freeze
 *
 * @param amount 冻结金额（毫）；余额不足时后端返回 402
 */
export async function walletFreeze(amount: number): Promise<WalletBalance> {
  const data = await request<Record<string, unknown>>("/v1/wallet/freeze", {
    method: "POST",
    body: { amount },
    auth: true,
  });
  return toWalletBalance(data);
}
