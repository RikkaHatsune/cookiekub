/* CookieKub: публичная конфигурация. Секретов здесь нет. */
(function () {
  "use strict";
  /*
   * Сайт лежит на GitHub Pages, а серверная часть — на Vercel.
   * Домен *.vercel.app в России блокируется, поэтому браузер обращается к API
   * через прокси-функцию Supabase (домен supabase.co открывается):
   *   https://pzkpzzfqdayumvvmmapi.supabase.co/functions/v1/ckapi/api/...
   * Прокси лежит в docs/edge/ckapi.ts. Если переменная cookiekub.apiBase
   * задана в localStorage, используется она (удобно для локальной отладки).
   */
  const PROXY_BASE = "https://pzkpzzfqdayumvvmmapi.supabase.co/functions/v1/ckapi";
  const isPages = /\.github\.io$/i.test(location.hostname);
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  const override = localStorage.getItem("cookiekub.apiBase");
  const production = PROXY_BASE;
  window.COOKIEKUB = {
    apiBase:
      override !== null
        ? override.replace(/\/$/, "")
        : isPages || isLocal
          ? production
          : "",
    supportEmail: "support@cookiekub.ru",
    brand: "CookieKub",
    authBrand: "KubanoID",
    version: "1.0.0",
  };
})();
