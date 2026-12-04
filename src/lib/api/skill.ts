import { request } from "./request";

/**
 * 技能市场 API。
 *
 * 价格单位：分（products.price），展示用 formatPrice（÷100）。
 */

/** 技能商品条目（products 表 + provider 关联）。 */
export interface SkillItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  cover?: string;
  status?: number;
  provider_name?: string;
  created_at?: string;
}

/** 技能详情（products + skill_details）。 */
export interface SkillDetail {
  endpoint?: string;
  method?: string;
  pricing_type?: number;
  provider_share?: number;
  platform_share?: number;
  influencer_share?: number;
  donation_share?: number;
  free_quota?: number;
  status?: string;
}

/** 技能列表分页响应。 */
export interface SkillListPage {
  list: SkillItem[];
  total: number;
  current_page: number;
  last_page: number;
}

/** 技能调用结果。 */
export interface SkillCallResult {
  call_id: number;
  result: unknown;
  billing: {
    cost: number;
    provider: number;
    platform: number;
    influencer: number;
    donation: number;
  };
}

/** 调用记录条目。 */
export interface SkillCallItem {
  id: number;
  request_id: string;
  product_id: number;
  status_code: number;
  duration_ms: number;
  cost: number;
  created_at?: string;
}

function toNum(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function toSkillItem(raw: Record<string, unknown>): SkillItem {
  const provider = raw.provider as Record<string, unknown> | undefined;
  return {
    id: toNum(raw.id),
    name: String(raw.name ?? ""),
    description: typeof raw.description === "string" ? raw.description : undefined,
    price: toNum(raw.price),
    cover: typeof raw.cover === "string" ? raw.cover : undefined,
    status: typeof raw.status === "number" ? raw.status : undefined,
    provider_name: provider ? String(provider.name ?? "") : undefined,
    created_at: typeof raw.created_at === "string" ? raw.created_at : undefined,
  };
}

/** 技能列表。GET /v1/skills（Laravel 分页结构在 data 内） */
export async function fetchSkills(): Promise<SkillListPage> {
  const data = await request<Record<string, unknown>>("/v1/skills");
  const rows = Array.isArray(data.data) ? (data.data as Record<string, unknown>[]) : [];
  return {
    list: rows.map(toSkillItem),
    total: toNum(data.total),
    current_page: toNum(data.current_page) || 1,
    last_page: toNum(data.last_page) || 1,
  };
}

/** 技能详情。GET /v1/skills/{id}，返回 { product, detail } */
export async function fetchSkillDetail(
  id: number,
): Promise<{ product: SkillItem; detail: SkillDetail | null }> {
  const data = await request<Record<string, unknown>>(`/v1/skills/${id}`);
  const product = (data.product ?? {}) as Record<string, unknown>;
  const rawDetail = data.detail as Record<string, unknown> | null;
  return {
    product: toSkillItem(product),
    detail: rawDetail
      ? {
          endpoint: typeof rawDetail.endpoint === "string" ? rawDetail.endpoint : undefined,
          method: typeof rawDetail.method === "string" ? rawDetail.method : undefined,
          pricing_type: typeof rawDetail.pricing_type === "number" ? rawDetail.pricing_type : undefined,
          provider_share: typeof rawDetail.provider_share === "number" ? rawDetail.provider_share : undefined,
          platform_share: typeof rawDetail.platform_share === "number" ? rawDetail.platform_share : undefined,
          influencer_share: typeof rawDetail.influencer_share === "number" ? rawDetail.influencer_share : undefined,
          donation_share: typeof rawDetail.donation_share === "number" ? rawDetail.donation_share : undefined,
          free_quota: typeof rawDetail.free_quota === "number" ? rawDetail.free_quota : undefined,
          status: typeof rawDetail.status === "string" ? rawDetail.status : undefined,
        }
      : null,
  };
}

/**
 * 调用技能。POST /v1/skills/{id}/call
 *
 * 需已创建 API Key（后端按用户取 key），余额不足返回 400。
 */
export async function callSkill(
  id: number,
  input: Record<string, unknown>,
  requestId?: string,
): Promise<SkillCallResult> {
  const body: Record<string, unknown> = { input };
  if (requestId) body.request_id = requestId;
  const data = await request<Record<string, unknown>>(`/v1/skills/${id}/call`, {
    method: "POST",
    body,
    auth: true,
  });
  const billing = (data.billing ?? {}) as Record<string, unknown>;
  return {
    call_id: toNum(data.call_id),
    result: data.result,
    billing: {
      cost: toNum(billing.cost),
      provider: toNum(billing.provider),
      platform: toNum(billing.platform),
      influencer: toNum(billing.influencer),
      donation: toNum(billing.donation),
    },
  };
}

/** 提交技能审核。POST /v1/skills/{id}/submit，仅技能所有者 */
export async function submitSkill(id: number): Promise<boolean> {
  await request<Record<string, unknown>>(`/v1/skills/${id}/submit`, {
    method: "POST",
    auth: true,
  });
  return true;
}

/** 我的技能调用记录。GET /v1/skills/calls */
export async function fetchSkillCalls(): Promise<SkillCallItem[]> {
  const data = await request<Record<string, unknown>[]>("/v1/skills/calls", { auth: true });
  const rows = Array.isArray(data) ? data : [];
  return rows.map((raw) => ({
    id: toNum(raw.id),
    request_id: String(raw.request_id ?? ""),
    product_id: toNum(raw.product_id),
    status_code: toNum(raw.status_code),
    duration_ms: toNum(raw.duration_ms),
    cost: toNum(raw.cost),
    created_at: typeof raw.created_at === "string" ? raw.created_at : undefined,
  }));
}
