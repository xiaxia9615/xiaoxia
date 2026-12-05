import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/config/components/admin/StatusBadge";
import { getAdminOrderDetail } from "@/lib/api/admin";
import { orderStatusLabel, orderStatusType } from "@/features/admin/ship-order-dialog";
import { formatPrice } from "@/data/products";
import { resolveImageUrl } from "@/lib/utils";
import { AppImage } from "@/components/system/app-image";

interface Props {
  orderId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5">
      <span className="w-24 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <span className="flex-1 text-sm">{value ?? "-"}</span>
    </div>
  );
}

export function OrderDetailDialog({ orderId, open, onOpenChange }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-order-detail", orderId],
    queryFn: () => getAdminOrderDetail(orderId!),
    enabled: orderId !== null && open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>订单详情</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">加载中...</div>
        ) : data ? (
          <div className="space-y-4">
            {/* 商品信息 */}
            <div className="flex gap-3 rounded-lg border p-3">
              <AppImage
                src={resolveImageUrl(data.product_cover)}
                alt={data.product_name}
                className="size-16 rounded-lg object-cover"
              />
              <div className="flex flex-col justify-center gap-1">
                <span className="text-sm font-medium">{data.product_name}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {data.product_nature === "virtual" ? "虚拟商品" : "实物商品"}
                  {data.product_type === 1 && (
                    <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700 ring-1 ring-inset ring-amber-600/20">
                      技能服务单
                    </span>
                  )}
                </span>
                <span className="text-sm font-bold text-clay">{formatPrice(data.amount)}</span>
              </div>
            </div>

            {/* 订单信息 */}
            <div className="rounded-lg border p-3">
              <Field label="订单号" value={data.order_no} />
              <Field label="金额" value={formatPrice(data.amount)} />
              <Field
                label="状态"
                value={
                  <StatusBadge
                    status={data.status_label ?? orderStatusLabel(data.status ?? "")}
                    type={orderStatusType(data.status ?? "")}
                  />
                }
              />
              <Field label="创建时间" value={data.created_at} />
              <Field label="支付时间" value={data.paid_at} />
            </div>

            {/* 买家信息 */}
            <div className="rounded-lg border p-3">
              <Field label="买家" value={data.user_name} />
              <Field label="邮箱" value={data.user_email} />
              <Field label="手机" value={data.user_phone} />
            </div>

            {/* 物流信息 */}
            {data.tracking_no && (
              <div className="rounded-lg border p-3">
                <Field label="快递单号" value={data.tracking_no} />
                <Field label="快递公司" value={data.express_company} />
                <Field label="发货时间" value={data.shipped_at} />
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-muted-foreground">订单不存在</div>
        )}
      </DialogContent>
    </Dialog>
  );
}
