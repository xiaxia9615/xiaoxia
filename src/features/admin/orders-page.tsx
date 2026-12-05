import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Eye, Truck } from "lucide-react";
import { AdminPageLayout } from "@/config/components/admin/AdminPageLayout";
import { DataTable, type DataTableColumn } from "@/config/components/admin/DataTable";
import { Pagination } from "@/config/components/admin/Pagination";
import { StatusBadge } from "@/config/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  exportAdminOrders,
  getAdminOrders,
  type AdminOrderItem,
  type AdminOrderListParams,
} from "@/lib/api/admin";
import { formatPrice } from "@/data/products";
import {
  ShipOrderDialog,
  orderStatusType,
  orderStatusLabel,
} from "@/features/admin/ship-order-dialog";
import { TrackingDialog } from "@/features/admin/tracking-dialog";
import { OrderDetailDialog } from "@/features/admin/order-detail-dialog";

const STATUS_OPTIONS = [
  { value: "", label: "全部状态" },
  { value: "pending", label: "待支付" },
  { value: "paid", label: "已支付" },
  { value: "pending_shipment", label: "待发货" },
  { value: "accepted", label: "已接单" },
  { value: "delivered", label: "待验收" },
  { value: "cancelled", label: "已取消" },
  { value: "completed", label: "已完成" },
  { value: "refunded", label: "已退款" },
];

const NATURE_OPTIONS = [
  { value: "", label: "全部性质" },
  { value: "physical", label: "实物" },
  { value: "virtual", label: "虚拟" },
];

/** 订单管理页：筛选、CSV 导出、发货/物流/详情三个对话框。 */
export function OrdersPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AdminOrderListParams>({});
  const [shippingOrder, setShippingOrder] = useState<AdminOrderItem | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<AdminOrderItem | null>(null);
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", page, filters],
    queryFn: () => getAdminOrders({ page, ...filters }),
  });

  const updateFilter = (key: keyof AdminOrderListParams, value: string) => {
    setFilters((prev: AdminOrderListParams) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncedUpdateFilter = (key: keyof AdminOrderListParams, value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateFilter(key, value), 300);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportAdminOrders(filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `orders-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      alert("导出失败，请稍后重试");
    } finally {
      setExporting(false);
    }
  };

  const columns: Array<DataTableColumn<AdminOrderItem>> = [
    { key: "order_no", header: "订单号", cell: (row) => row.order_no },
    { key: "product_name", header: "商品", cell: (row) => row.product_name ?? "-" },
    { key: "user_name", header: "用户", cell: (row) => row.user_name ?? "-" },
    { key: "amount", header: "金额", cell: (row) => formatPrice(row.amount ?? 0) },
    {
      key: "nature",
      header: "性质",
      cell: (row) =>
        row.nature === "virtual" ? (
          <StatusBadge status="虚拟" type="warning" />
        ) : (
          <StatusBadge status="实物" type="default" />
        ),
    },
    {
      key: "status",
      header: "状态",
      cell: (row) => (
        <StatusBadge
          status={row.status_label ?? orderStatusLabel(row.status ?? "")}
          type={orderStatusType(row.status ?? "")}
        />
      ),
    },
    { key: "created_at", header: "创建时间", cell: (row) => row.created_at ?? "-" },
    {
      key: "actions",
      header: "操作",
      cell: (row) => {
        return (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setDetailOrderId(row.id)}>
              <Eye className="h-3 w-3" />
            </Button>
            {row.nature === "virtual" ? (
              <span className="text-xs text-slate-500">已自动交付</span>
            ) : row.status === "paid" || row.status === "pending_shipment" ? (
              <Button variant="outline" size="sm" onClick={() => setShippingOrder(row)}>
                <Truck className="mr-1 h-3 w-3" />
                发货
              </Button>
            ) : row.tracking_no ? (
              <Button variant="outline" size="sm" onClick={() => setTrackingOrder(row)}>
                <Truck className="mr-1 h-3 w-3" />
                物流
              </Button>
            ) : (
              <span className="text-xs text-slate-600">-</span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <AdminPageLayout title="订单管理" description="全部订单的查询与跟踪">
      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">订单号</label>
          <Input
            className="w-40"
            placeholder="搜索订单号"
            value={filters.keyword ?? ""}
            onChange={(e) => debouncedUpdateFilter("keyword", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">用户</label>
          <Input
            className="w-40"
            placeholder="ID/手机/邮箱"
            value={filters.user_keyword ?? ""}
            onChange={(e) => debouncedUpdateFilter("user_keyword", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">状态</label>
          <select
            className="h-9 rounded border bg-background px-3 text-sm"
            value={filters.status ?? ""}
            onChange={(e) => updateFilter("status", e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">性质</label>
          <select
            className="h-9 rounded border bg-background px-3 text-sm"
            value={filters.nature ?? ""}
            onChange={(e) => updateFilter("nature", e.target.value)}
          >
            {NATURE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">开始日期</label>
          <Input
            type="date"
            className="w-36 h-10"
            value={filters.date_from ?? ""}
            onChange={(e) => updateFilter("date_from", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">结束日期</label>
          <Input
            type="date"
            className="w-36 h-10"
            value={filters.date_to ?? ""}
            onChange={(e) => updateFilter("date_to", e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          disabled={exporting}
          onClick={() => void handleExport()}
        >
          <Download className="mr-1 h-4 w-4" />
          {exporting ? "导出中…" : "导出 CSV"}
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={data?.list ?? []}
        isLoading={isLoading}
        emptyText="暂无订单"
        pagination={
          <Pagination
            page={data?.current_page ?? page}
            lastPage={data?.last_page ?? 1}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        }
      />
      <ShipOrderDialog
        order={shippingOrder}
        open={shippingOrder !== null}
        onOpenChange={(open) => {
          if (!open) setShippingOrder(null);
        }}
      />
      <TrackingDialog
        order={trackingOrder}
        open={trackingOrder !== null}
        onOpenChange={(open) => {
          if (!open) setTrackingOrder(null);
        }}
      />
      <OrderDetailDialog
        orderId={detailOrderId}
        open={detailOrderId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailOrderId(null);
        }}
      />
    </AdminPageLayout>
  );
}
