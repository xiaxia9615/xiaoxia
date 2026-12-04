import { request } from "./request";

/**
 * 分销（达人关系）API。
 *
 * 业务约束：一个用户仅可绑定一次；不可绑定自己；达人必须存在。
 */

/** 达人关系。 */
export interface DistributorRelation {
  id: number;
  user_id: number;
  distributor_id: number;
  distributor_name?: string;
  created_at?: string | null;
}

function toNum(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function toRelation(raw: Record<string, unknown>): DistributorRelation {
  const distributor = raw.distributor as Record<string, unknown> | undefined;
  return {
    id: toNum(raw.id),
    user_id: toNum(raw.user_id),
    distributor_id: toNum(raw.distributor_id),
    distributor_name: distributor ? String(distributor.name ?? "") : undefined,
    created_at: typeof raw.created_at === "string" ? raw.created_at : null,
  };
}

/** 查询我的上级达人。GET /v1/distributor/relation，未绑定返回 null */
export async function fetchDistributorRelation(): Promise<DistributorRelation | null> {
  const data = await request<Record<string, unknown> | null>("/v1/distributor/relation", {
    auth: true,
  });
  if (!data || typeof data !== "object") return null;
  return toRelation(data);
}

/**
 * 绑定上级达人。POST /v1/distributor/bind
 *
 * @param distributorId 达人用户 ID；绑定自己、达人不存、重复绑定均返回 400
 */
export async function bindDistributor(distributorId: number): Promise<DistributorRelation> {
  const data = await request<Record<string, unknown>>("/v1/distributor/bind", {
    method: "POST",
    body: { distributor_id: distributorId },
    auth: true,
  });
  return toRelation(data);
}
