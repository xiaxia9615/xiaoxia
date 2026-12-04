import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { StatusBadge } from "@/config/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { getAdminUserDetail, updateUserRoles, type AdminUserDetail } from "@/lib/api/admin";
import { toErrorMessage } from "@/lib/api/request";

interface Props {
  userId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SUPER_ADMIN_IDS = [1, 2];

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5">
      <span className="w-24 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <span className="flex-1 text-sm">{value ?? "-"}</span>
    </div>
  );
}

function RoleRow({ label, checked, onToggle, disabled }: { label: string; checked: boolean; onToggle: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onToggle} disabled={disabled} />
    </div>
  );
}

export function UserDetailDialog({ userId, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const [roles, setRoles] = useState<Partial<AdminUserDetail>>({});
  const [syncedData, setSyncedData] = useState<AdminUserDetail | undefined>(undefined);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-user-detail", userId],
    queryFn: () => getAdminUserDetail(userId!),
    enabled: userId !== null && open,
  });

  // 渲染期间调整状态（React 官方模式）：数据变化时同步角色开关，避免 effect 级联渲染
  if (data && data !== syncedData) {
    setSyncedData(data);
    setRoles({
      is_admin: data.is_admin,
      is_finance: data.is_finance,
      is_developer: data.is_developer,
      is_super_admin: data.is_super_admin,
    });
  }

  const rolesMutation = useMutation({
    mutationFn: () => updateUserRoles(userId!, roles),
    onSuccess: (result) => {
      toast.success("角色已更新", { description: `用户 ${result.name} 角色修改成功` });
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error("更新失败", { description: toErrorMessage(err) });
    },
  });

  const isSuperAdmin = userId !== null && SUPER_ADMIN_IDS.includes(userId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>用户详情</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">加载中...</div>
        ) : data ? (
          <div className="space-y-4">
            {/* 基本信息 */}
            <div className="rounded-lg border p-3">
              <Field label="用户ID" value={data.id} />
              <Field label="用户名" value={data.name} />
              <Field label="邮箱" value={data.email} />
              <Field label="手机" value={data.phone} />
              <Field label="性别" value={data.sex === 1 ? "男" : data.sex === 2 ? "女" : "未知"} />
              <Field
                label="状态"
                value={
                  <StatusBadge
                    status={data.is_active ? "正常" : "封禁"}
                    type={data.is_active ? "success" : "danger"}
                  />
                }
              />
              <Field label="注册时间" value={data.created_at} />
            </div>

            {/* 角色管理 */}
            <div className="rounded-lg border p-3">
              <div className="mb-2 text-sm font-medium">角色管理</div>
              {isSuperAdmin ? (
                <div className="py-2 text-xs text-muted-foreground">超级管理员角色不可修改</div>
              ) : (
                <>
                  <RoleRow
                    label="管理员"
                    checked={roles.is_admin ?? false}
                    onToggle={(v) => setRoles((prev) => ({ ...prev, is_admin: v }))}
                  />
                  <RoleRow
                    label="财务"
                    checked={roles.is_finance ?? false}
                    onToggle={(v) => setRoles((prev) => ({ ...prev, is_finance: v }))}
                  />
                  <RoleRow
                    label="开发者"
                    checked={roles.is_developer ?? false}
                    onToggle={(v) => setRoles((prev) => ({ ...prev, is_developer: v }))}
                  />
                  <RoleRow
                    label="超级管理员"
                    checked={roles.is_super_admin ?? false}
                    onToggle={(v) => setRoles((prev) => ({ ...prev, is_super_admin: v }))}
                  />
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-muted-foreground">用户不存在</div>
        )}

        {data && !isSuperAdmin && (
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              onClick={() => rolesMutation.mutate()}
              disabled={rolesMutation.isPending}
            >
              {rolesMutation.isPending ? "保存中..." : "保存角色"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
