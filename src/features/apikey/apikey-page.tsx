import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createApiKey,
  fetchApiKeys,
  revokeApiKey,
  toErrorMessage,
  type ApiKeyCreated,
} from "@/lib/api";
import { useAuth } from "@/features/account/auth-provider";
import { useRequireLogin } from "@/features/account/use-require-login";

/** API Key 管理：列表 + 创建（明文仅一次）+ 吊销。 */
export function ApiKeyPage() {
  const { user } = useAuth();
  const ready = useRequireLogin("/api-keys");
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [created, setCreated] = useState<ApiKeyCreated | null>(null);

  const listQuery = useQuery({
    queryKey: ["api-keys"],
    queryFn: fetchApiKeys,
    enabled: Boolean(user),
  });

  const createMutation = useMutation({
    mutationFn: () => createApiKey(name),
    onSuccess: (res) => {
      setCreated(res);
      setName("");
      toast.success("密钥已创建", { description: "请立即复制保存，关闭后无法再次查看。" });
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: (err) => {
      toast.error("创建失败", { description: toErrorMessage(err) });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: number) => revokeApiKey(id),
    onSuccess: () => {
      toast.success("密钥已吊销");
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: (err) => {
      toast.error("吊销失败", { description: toErrorMessage(err) });
    },
  });

  const copyKey = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("已复制到剪贴板");
    } catch {
      toast.error("复制失败", { description: "请手动选中文本复制" });
    }
  };

  if (!ready) {
    return null;
  }

  const list = listQuery.data ?? [];

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <header className="mb-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-clay">
            开放能力
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">API Key</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            调用技能市场需要 API Key。密钥明文仅在创建时展示一次，服务器只保存哈希。
          </p>
        </header>

        <section className="rounded-xl border bg-card p-5">
          <h2 className="font-display text-lg font-semibold text-foreground">新建密钥</h2>
          <div className="mt-4 flex gap-3">
            <Input
              placeholder="密钥名称，如：本地开发"
              className="h-10 max-w-xs"
              value={name}
              maxLength={50}
              onChange={(e) => setName(e.target.value)}
            />
            <Button
              className="h-10"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              <Plus className="size-4" />
              创建
            </Button>
          </div>

          {created && (
            <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                <AlertTriangle className="size-4" />
                请立即复制，关闭页面后无法再次查看
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded bg-surface px-3 py-2 font-mono text-xs text-foreground">
                  {created.key}
                </code>
                <Button size="sm" variant="outline" onClick={() => void copyKey(created.key)}>
                  <Copy className="size-3.5" />
                  复制
                </Button>
              </div>
            </div>
          )}
        </section>

        <section className="mt-6">
          <h2 className="mb-3 font-display text-lg font-semibold text-foreground">我的密钥</h2>
          {listQuery.isLoading ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : list.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card/60 py-16 text-center">
              <KeyRound className="mx-auto size-10 text-muted-foreground/40" />
              <p className="mt-4 font-display text-xl text-foreground">还没有密钥</p>
              <p className="mt-2 text-sm text-muted-foreground">创建后可调用技能市场接口。</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {list.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{item.name}</p>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {item.key_prefix}••••••••
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      创建于 {item.created_at ?? "—"}
                      {item.last_used_at ? ` · 最近使用 ${item.last_used_at}` : " · 从未使用"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        item.status === 1
                          ? "rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600"
                          : "rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"
                      }
                    >
                      {item.status === 1 ? "启用" : "已吊销"}
                    </span>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={item.status !== 1 || revokeMutation.isPending}
                      onClick={() => {
                        if (window.confirm(`确认吊销密钥「${item.name}」？吊销后不可恢复。`)) {
                          revokeMutation.mutate(item.id);
                        }
                      }}
                    >
                      <Trash2 className="size-3.5" />
                      吊销
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </SiteLayout>
  );
}
