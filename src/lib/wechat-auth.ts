import { wechatMiniLogin } from "./api/user";

/**
 * 微信环境静默登录拦截。
 * 从回调 URL 中提取 code 后走 API 层完成登录，写入 token 后刷新页面。
 */
export const initWechatAuth = (): void => {
  const isWechat = /MicroMessenger/i.test(navigator.userAgent);
  if (!isWechat) return;

  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get("code");
  if (!code) return;

  window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);

  void wechatMiniLogin(code)
    .then(({ token }) => {
      if (token) {
        window.location.reload();
        return;
      }
      console.error("[wechat-auth] 登录响应未返回 token");
    })
    .catch((err: unknown) => {
      console.error("[wechat-auth] 微信登录失败", err);
    });
};
