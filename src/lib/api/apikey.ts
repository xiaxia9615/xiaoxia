import { request } from "./request";

/**
 * 个人 API Key 管理 API。
 *
 * 说明：后端仅存 SHA256 哈希，明文 key 只在创建时返回一次，请提示用户立即保存。
 */

/** API Key 列表条目（不含明文）。 */
export interface ApiKeyItem {
  id: number;
  name: string;
  key_prefix: string;
  status: number;
  last_used_at?: string | null;
  created_at?: string | null;
}

/** 新建 API Key 结果（key 为明文，仅此一次）。 */
export interface ApiKeyCreated {
  id: number;
  name: string;
  key: string;
}

function toNum(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function toApiKeyItem(raw: Record<string, unknown>): ApiKeyItem {
  return {
    id: toNum(raw.id),
    name: String(raw.name ?? ""),
    key_prefix: String(raw.key_prefix ?? ""),
    status: toNum(raw.status),
    last_used_at: typeof raw.last_used_at === "string" ? raw.last_used_at : null,
    created_at: typeof raw.created_at === "string" ? raw.created_at : null,
  };
}

/** 我的 API Key 列表。GET /v1/api-keys */
export async function fetchApiKeys(): Promise<ApiKeyItem[]> {
  const data = await request<Record<string, unknown>[]>("/v1/api-keys", { auth: true });
  const rows = Array.isArray(data) ? data : [];
  return rows.map(toApiKeyItem);
}

/**
 * 创建 API Key。POST /v1/api-keys
 *
 * 返回的 key 为明文，仅此一次，调用方需立即展示给用户保存。
 */
export async function createApiKey(name?: string): Promise<ApiKeyCreated> {
  const body: Record<string, unknown> = {};
  if (name && name.trim()) body.name = name.trim();
  const data = await request<Record<string, unknown>>("/v1/api-keys", {
    method: "POST",
    body,
    auth: true,
  });
  return {
    id: toNum(data.id),
    name: String(data.name ?? ""),
    key: String(data.key ?? ""),
  };
}

/** 吊销 API Key（软删除，status 置 0）。DELETE /v1/api-keys/{id} */
export async function revokeApiKey(id: number): Promise<boolean> {
  await request<Record<string, unknown>>(`/v1/api-keys/${id}`, {
    method: "DELETE",
    auth: true,
  });
  return true;
}
