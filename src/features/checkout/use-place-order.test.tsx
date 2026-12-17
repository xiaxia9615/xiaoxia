import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePlaceOrder } from "./use-place-order";

const spies = vi.hoisted(() => ({
  navigate: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  fetchAddresses: vi.fn(),
  fetchCheckout: vi.fn(),
  buyAdd: vi.fn(),
  startPay: vi.fn(),
  track: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => spies.navigate,
}));

vi.mock("sonner", () => ({
  toast: {
    success: spies.toastSuccess,
    error: spies.toastError,
    info: vi.fn(),
  },
}));

vi.mock("@/lib/api", () => ({
  fetchAddresses: spies.fetchAddresses,
  fetchCheckout: spies.fetchCheckout,
  buyAdd: spies.buyAdd,
  toErrorMessage: (err: unknown, fallback = "操作失败，请稍后重试") =>
    err instanceof Error ? err.message : fallback,
}));

vi.mock("@/features/payment", () => ({
  startPay: spies.startPay,
}));

vi.mock("@/lib/observability", () => ({
  TRACK_EVENTS: { placeOrder: "placeOrder" },
  track: spies.track,
}));

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

const ADDRESS = {
  address_id: 1,
  name: "张三",
  phone: "13800000000",
  province: "省",
  city: "市",
  district: "区",
  detail: "详情",
  is_default: true,
};

const CHECKOUT = {
  items: [{ goods_id: 1, name: "商品", count: 1, price: 1000 }],
  payments: [{ id: 1, name: "alipay" }],
  total_price: 1000,
  shipping_amount: 0,
  actual_price: 1000,
};

const ORDER = { order_ids: [100], order_sn: "SN123", payment_id: 0 };

describe("usePlaceOrder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    spies.fetchAddresses.mockResolvedValue([ADDRESS]);
    spies.fetchCheckout.mockResolvedValue(CHECKOUT);
    spies.buyAdd.mockResolvedValue(ORDER);
    spies.startPay.mockResolvedValue({ type: "launched", orderId: 100 });
  });

  it("解析合法 ids 到 idArr", () => {
    const { result } = renderHook(() => usePlaceOrder("1,2,3"), { wrapper: makeWrapper() });
    expect(result.current.idArr).toEqual([1, 2, 3]);
  });

  it("过滤非法 ids", () => {
    const { result } = renderHook(() => usePlaceOrder("1,abc,0,-1,2"), { wrapper: makeWrapper() });
    expect(result.current.idArr).toEqual([1, 2]);
  });

  it("qr_code 时打开 qrDialog 而不跳转", async () => {
    spies.startPay.mockResolvedValue({ type: "qr_code", qrCode: "weixin://pay", orderId: 100 });

    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses.length).toBe(1);
      expect(result.current.checkout).toBeTruthy();
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => {
      expect(result.current.qrDialog.open).toBe(true);
    });
    expect(result.current.qrDialog.qrCode).toBe("weixin://pay");
    expect(result.current.qrDialog.orderId).toBe(100);
    expect(spies.toastSuccess).toHaveBeenCalledWith("订单已创建，请扫码支付");
    expect(spies.navigate).not.toHaveBeenCalled();
  });

  it("launched 时跳转到 /orders", async () => {
    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses.length).toBe(1);
      expect(result.current.checkout).toBeTruthy();
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => {
      expect(spies.navigate).toHaveBeenCalledWith({ to: "/orders" });
    });
    expect(spies.toastSuccess).toHaveBeenCalledWith("下单成功");
  });

  it("缺地址时跳转到 /address 并提示", async () => {
    spies.fetchAddresses.mockResolvedValue([]);

    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses).toEqual([]);
      expect(result.current.checkout).toBeTruthy();
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => {
      expect(spies.navigate).toHaveBeenCalledWith({ to: "/address" });
    });
    expect(spies.toastError).toHaveBeenCalledWith("请先添加收货地址");
  });

  it("结算无商品时提示错误", async () => {
    spies.fetchCheckout.mockResolvedValue({ ...CHECKOUT, items: [] });

    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses.length).toBe(1);
      expect(result.current.checkout).toBeTruthy();
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => {
      expect(spies.toastError).toHaveBeenCalledWith("没有可结算的商品");
    });
  });

  it("buyAdd 返回空 order_ids 时提示错误", async () => {
    spies.buyAdd.mockResolvedValue({ order_ids: [], order_sn: "", payment_id: 0 });

    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses.length).toBe(1);
      expect(result.current.checkout).toBeTruthy();
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => {
      expect(spies.toastError).toHaveBeenCalledWith("下单失败，请稍后重试");
    });
  });

  it("setPayment 后 startPay 收到对应渠道", async () => {
    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses.length).toBe(1);
      expect(result.current.checkout).toBeTruthy();
    });

    act(() => {
      result.current.setPayment("weixin");
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => {
      expect(spies.startPay).toHaveBeenCalledWith(expect.any(Object), "weixin");
    });
  });

  it("closeQrDialog 关闭弹窗", async () => {
    spies.startPay.mockResolvedValue({ type: "qr_code", qrCode: "weixin://pay", orderId: 100 });

    const { result } = renderHook(() => usePlaceOrder("1"), { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(result.current.addresses.length).toBe(1);
      expect(result.current.checkout).toBeTruthy();
    });

    await act(async () => {
      result.current.submitOrder();
    });

    await waitFor(() => expect(result.current.qrDialog.open).toBe(true));

    act(() => {
      result.current.closeQrDialog();
    });

    expect(result.current.qrDialog.open).toBe(false);
  });
});
