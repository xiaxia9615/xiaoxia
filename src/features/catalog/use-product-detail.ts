import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  buyAdd,
  fetchAddresses,
  fetchFavorStatus,
  fetchProduct,
  setFavorite,
  toErrorMessage,
} from "@/lib/api";
import { ApiError } from "@/lib/api/request";
import { startPay, payErrorMessage } from "@/features/payment";
import { useCartState } from "@/features/cart/cart-provider";
import { useAuth } from "@/features/account/auth-provider";
import { getProduct, isDemoProduct, type Product } from "@/data/products";
import { TRACK_EVENTS, track } from "@/lib/observability";

/**
 * 商品详情四态：
 * - loading：数字 id 的接口请求进行中
 * - notfound：slug 未命中本地目录，或接口返回 404
 * - error：接口请求失败（网络/服务端错误），可重试
 * - ok：拿到商品（api 真实商品可交易，demo 演示商品不可交易）
 */
export type ProductState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string; retry: () => void }
  | { status: "ok"; product: Product; isDemo: boolean };

/**
 * 商品详情页业务逻辑：详情查询、收藏、加购、立即购买。
 * 页面组件只负责渲染与交互状态（图集索引、数量）。
 */
export function useProductDetail(productId: string) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { add } = useCartState();
  const { user } = useAuth();

  const [qty, setQty] = useState(1);
  const [buying, setBuying] = useState(false);

  /** slug（非纯数字 id）走本地静态目录，数字 id 走后端接口。 */
  const isSlug = !/^\d+$/.test(productId);

  const productQuery = useQuery({
    queryKey: ["product", productId],
    queryFn: () => fetchProduct(productId),
    enabled: !isSlug,
  });

  const {
    isPending: productIsPending,
    isError: productIsError,
    error: productError,
    data: productData,
    refetch: productRefetch,
  } = productQuery;

  const state: ProductState = useMemo(() => {
    if (isSlug) {
      const demo = getProduct(productId);
      return demo
        ? { status: "ok", product: demo, isDemo: isDemoProduct(demo) }
        : { status: "notfound" };
    }
    if (productIsPending) return { status: "loading" };
    if (productIsError) {
      const err = productError;
      return {
        status: "error",
        message: err instanceof ApiError ? err.message : "网络异常，请稍后重试",
        retry: () => void productRefetch(),
      };
    }
    const product = productData;
    if (!product) return { status: "notfound" };
    return { status: "ok", product, isDemo: isDemoProduct(product) };
  }, [
    isSlug,
    productId,
    productIsPending,
    productIsError,
    productError,
    productData,
    productRefetch,
  ]);

  const product = state.status === "ok" ? state.product : undefined;

  const favorQuery = useQuery({
    queryKey: ["favor", productId],
    queryFn: () => fetchFavorStatus(Number(productId)),
    enabled: Boolean(user) && !isSlug,
  });
  const favorited = favorQuery.data ?? false;

  const favorMut = useMutation({
    mutationFn: (next: boolean) => setFavorite(Number(productId), next),
    onSuccess: (ok) => {
      if (!ok) {
        toast.error("收藏操作失败", { description: "请稍后重试" });
        return;
      }
      toast.success(favorited ? "已取消收藏" : "已收藏");
      void queryClient.invalidateQueries({ queryKey: ["favor", productId] });
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });

  const addressesQuery = useQuery({
    queryKey: ["addresses"],
    queryFn: fetchAddresses,
    enabled: Boolean(user),
  });

  const toggleFavorite = useCallback(async () => {
    if (state.status !== "ok") return;
    if (!user) {
      toast.info("请先登录后再收藏");
      await navigate({ to: "/login", search: { redirect: `/products/${productId}` } });
      return;
    }
    favorMut.mutate(!favorited);
  }, [state, user, favorited, favorMut, navigate, productId]);

  const addToCart = useCallback(async () => {
    if (state.status !== "ok") return;
    if (state.isDemo) {
      toast.error("演示商品暂不支持下单", { description: "请选购在线商品目录中的商品。" });
      return;
    }
    const ok = await add(state.product.id, qty);
    if (ok) {
      track(TRACK_EVENTS.addToCart, { goodsId: state.product.id, quantity: qty });
      toast.success("已加入购物车", { description: `${state.product.name} × ${qty}` });
    }
  }, [state, add, qty]);

  /** 立即购买：直购下单（buy_type=goods）后唤起支付。 */
  const buyNow = useCallback(async () => {
    if (state.status !== "ok") return;
    if (!user) {
      toast.info("请先登录后再购买");
      await navigate({ to: "/login" });
      return;
    }
    if (state.isDemo) {
      toast.error("演示商品暂不支持下单", { description: "请选购在线商品目录中的商品。" });
      return;
    }
    const addresses = addressesQuery.data ?? [];
    const defaultAddr = addresses.find((a) => a.is_default) ?? addresses[0];
    if (!defaultAddr) {
      toast.info("请先添加收货地址", {
        description: "购买需要收货地址，先去地址管理添加一个吧。",
      });
      await navigate({ to: "/address" });
      return;
    }

    setBuying(true);
    try {
      const order = await buyAdd({
        buyType: "goods",
        goodsData: [{ goods_id: Number(state.product.id), stock: qty }],
        addressId: defaultAddr.address_id,
      });
      await startPay(order);
    } catch (err) {
      toast.error("下单未完成", { description: payErrorMessage(err) || toErrorMessage(err) });
    } finally {
      setBuying(false);
    }
  }, [state, user, qty, addressesQuery.data, navigate]);

  return {
    state,
    product,
    isFetching: productQuery.isFetching,
    favorited,
    toggleFavorite,
    addToCart,
    buyNow,
    buying,
    qty,
    setQty,
  };
}
