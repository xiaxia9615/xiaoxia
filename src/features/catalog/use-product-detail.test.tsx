import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/data/products";
import { useProductDetail } from "./use-product-detail";

const spies = vi.hoisted(() => ({
  navigate: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
  fetchProduct: vi.fn(),
  fetchFavorStatus: vi.fn(),
  setFavorite: vi.fn(),
  buyAdd: vi.fn(),
  fetchAddresses: vi.fn(),
  startPay: vi.fn(),
  payErrorMessage: vi.fn(),
  toErrorMessage: vi.fn(),
  add: vi.fn(),
  track: vi.fn(),
}));

// 测试用例可以改这个变量来模拟登录/未登录
let mockUser: { id: number } | null = { id: 1 };

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => spies.navigate,
}));

vi.mock("sonner", () => ({
  toast: {
    success: spies.toastSuccess,
    error: spies.toastError,
    info: spies.toastInfo,
  },
}));

vi.mock("@/lib/api", () => ({
  fetchProduct: spies.fetchProduct,
  fetchFavorStatus: spies.fetchFavorStatus,
  setFavorite: spies.setFavorite,
  buyAdd: spies.buyAdd,
  fetchAddresses: spies.fetchAddresses,
  toErrorMessage: spies.toErrorMessage,
}));

vi.mock("@/lib/api/request", () => ({
  ApiError: class ApiError extends Error {
    constructor(public kind: string, message: string) {
      super(message);
    }
  },
}));

vi.mock("@/features/payment", () => ({
  startPay: spies.startPay,
  payErrorMessage: spies.payErrorMessage,
}));

vi.mock("@/features/cart/cart-provider", () => ({
  useCartState: () => ({ add: spies.add }),
}));

vi.mock("@/features/account/auth-provider", () => ({
  useAuth: () => ({ user: mockUser }),
}));

vi.mock("@/lib/observability", () => ({
  TRACK_EVENTS: { addToCart: "addToCart" },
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

const API_PRODUCT: Product = {
  id: "5",
  source: "api",
  name: "真实商品",
  category: "drink",
  price: 1000,
  originalPrice: 1000,
  rating: 4.5,
  reviews: 10,
  description: "描述",
  detail: "详情",
  tags: [],
  image: "/img.png",
};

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

const ORDER = { order_ids: [100], order_sn: "SN123", payment_id: 0 };

describe("useProductDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = { id: 1 };
    spies.fetchProduct.mockResolvedValue(API_PRODUCT);
    spies.fetchFavorStatus.mockResolvedValue(false);
    spies.setFavorite.mockResolvedValue(true);
    spies.buyAdd.mockResolvedValue(ORDER);
    spies.fetchAddresses.mockResolvedValue([ADDRESS]);
    spies.startPay.mockResolvedValue({ type: "launched", orderId: 100 });
    spies.payErrorMessage.mockReturnValue("");
    spies.toErrorMessage.mockReturnValue("");
    spies.add.mockResolvedValue(true);
  });

  describe("state 状态机", () => {
    it("slug 命中本地目录时返回 ok + isDemo:true", () => {
      const { result } = renderHook(() => useProductDetail("mug-terracotta"), {
        wrapper: makeWrapper(),
      });
      expect(result.current.state.status).toBe("ok");
      if (result.current.state.status === "ok") {
        expect(result.current.state.isDemo).toBe(true);
      }
    });

    it("slug 未命中时返回 notfound", () => {
      const { result } = renderHook(() => useProductDetail("not-exist-slug"), {
        wrapper: makeWrapper(),
      });
      expect(result.current.state.status).toBe("notfound");
    });

    it("数字 id 加载中返回 loading", () => {
      spies.fetchProduct.mockReturnValue(new Promise(() => {}));
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      expect(result.current.state.status).toBe("loading");
    });

    it("数字 id 加载成功返回 ok + isDemo:false", async () => {
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      if (result.current.state.status === "ok") {
        expect(result.current.state.isDemo).toBe(false);
      }
    });

    it("数字 id 不存在（fetchProduct 返回 undefined）→ notfound", async () => {
      spies.fetchProduct.mockResolvedValue(null);
      const { result } = renderHook(() => useProductDetail("99999"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("notfound"));
    });

    it("数字 id 接口报错 → error + retry 函数", async () => {
      spies.fetchProduct.mockRejectedValue(new Error("boom"));
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("error"));
      if (result.current.state.status === "error") {
        expect(result.current.state.message).toBe("网络异常，请稍后重试");
        expect(typeof result.current.state.retry).toBe("function");
      }
    });
  });

  describe("toggleFavorite", () => {
    it("未登录时跳转登录页", async () => {
      mockUser = null;
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await act(async () => {
        await result.current.toggleFavorite();
      });
      expect(spies.navigate).toHaveBeenCalledWith({
        to: "/login",
        search: { redirect: "/products/5" },
      });
    });

    it("已登录时调用 setFavorite", async () => {
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await act(async () => {
        await result.current.toggleFavorite();
      });
      await waitFor(() => {
        expect(spies.setFavorite).toHaveBeenCalledWith(5, true);
      });
    });
  });

  describe("addToCart", () => {
    it("真实商品成功加购并 toast", async () => {
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await act(async () => {
        await result.current.addToCart();
      });
      expect(spies.add).toHaveBeenCalledWith("5", 1);
      expect(spies.toastSuccess).toHaveBeenCalledWith(
        "已加入购物车",
        expect.objectContaining({ description: "真实商品 × 1" }),
      );
    });

    it("demo 商品拦截，不调用 add", async () => {
      const { result } = renderHook(() => useProductDetail("mug-terracotta"), {
        wrapper: makeWrapper(),
      });
      await act(async () => {
        await result.current.addToCart();
      });
      expect(spies.add).not.toHaveBeenCalled();
      expect(spies.toastError).toHaveBeenCalledWith(
        "演示商品暂不支持下单",
        expect.anything(),
      );
    });

    it("add 返回 false 时不弹成功 toast", async () => {
      spies.add.mockResolvedValue(false);
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await act(async () => {
        await result.current.addToCart();
      });
      expect(spies.add).toHaveBeenCalled();
      expect(spies.toastSuccess).not.toHaveBeenCalled();
    });
  });

  describe("buyNow", () => {
    it("未登录时跳转登录页", async () => {
      mockUser = null;
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await act(async () => {
        await result.current.buyNow();
      });
      expect(spies.navigate).toHaveBeenCalledWith({ to: "/login" });
      expect(spies.buyAdd).not.toHaveBeenCalled();
    });

    it("demo 商品被拦截", async () => {
      const { result } = renderHook(() => useProductDetail("mug-terracotta"), {
        wrapper: makeWrapper(),
      });
      await act(async () => {
        await result.current.buyNow();
      });
      expect(spies.buyAdd).not.toHaveBeenCalled();
      expect(spies.toastError).toHaveBeenCalledWith(
        "演示商品暂不支持下单",
        expect.anything(),
      );
    });

    it("缺收货地址时跳 /address", async () => {
      spies.fetchAddresses.mockResolvedValue([]);
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      await act(async () => {
        await result.current.buyNow();
      });
      await waitFor(() => {
        expect(spies.navigate).toHaveBeenCalledWith({ to: "/address" });
      });
    });

    it("正常下单调用 buyAdd + startPay", async () => {
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await waitFor(() => expect(spies.fetchAddresses).toHaveBeenCalled());
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      await act(async () => {
        await result.current.buyNow();
      });
      await waitFor(() => {
        expect(spies.buyAdd).toHaveBeenCalled();
      });
      expect(spies.startPay).toHaveBeenCalledWith(ORDER);
    });

    it("buyAdd 抛错时 toast 错误", async () => {
      spies.buyAdd.mockRejectedValue(new Error("库存不足"));
      spies.toErrorMessage.mockReturnValue("库存不足");
      const { result } = renderHook(() => useProductDetail("5"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(result.current.state.status).toBe("ok"));
      await waitFor(() => expect(spies.fetchAddresses).toHaveBeenCalled());
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      await act(async () => {
        await result.current.buyNow();
      });
      await waitFor(() => {
        expect(spies.toastError).toHaveBeenCalledWith(
          "下单未完成",
          expect.objectContaining({ description: "库存不足" }),
        );
      });
    });
  });
});
