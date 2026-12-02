// Supabase Edge Function: ckapi
// Прокси к Flask API на Vercel: делаем API доступным по домену supabase.co,
// который открывается в РФ (*.vercel.app там блокируется).
//
// Развёртывание: Supabase Dashboard → Edge Functions → Deploy a new function →
// Via Editor, имя: ckapi, Verify JWT: OFF. Код — содержимое этого файла.
//
// Адрес: https://pzkpzzfqdayumvvmmapi.supabase.co/functions/v1/ckapi/api/...
// Префикс /functions/v1/ckapi отрезается, остальное уходит на UPSTREAM.

const UPSTREAM = "https://cookiekub.vercel.app";
const PREFIX = "/functions/v1/ckapi";

const ALLOWED_ORIGINS = [
  "https://rikkahatsune.github.io",
  "https://cookiekub.vercel.app",
  "http://127.0.0.1:8000",
  "http://localhost:8000",
];

const SKIP_REQ_HEADERS = new Set([
  "host",
  "origin",
  "referer",
  "connection",
  "content-length",
  "accept-encoding",
]);

const SKIP_RES_HEADERS = new Set([
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection",
  "access-control-allow-origin",
  "access-control-allow-credentials",
  "access-control-allow-headers",
  "access-control-allow-methods",
]);

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  const cors: Record<string, string> = {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type, accept, x-requested-with",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const url = new URL(req.url);
  let path = url.pathname;
  if (path.startsWith(PREFIX)) {
    path = path.slice(PREFIX.length);
  } else if (path.startsWith("/ckapi")) {
    path = path.slice("/ckapi".length);
  }
  if (!path.startsWith("/")) path = "/" + path;

  const target = UPSTREAM + path + url.search;

  const headers = new Headers();
  for (const [k, v] of req.headers.entries()) {
    if (!SKIP_REQ_HEADERS.has(k.toLowerCase())) headers.set(k, v);
  }
  headers.set("x-forwarded-host", url.host);

  const init: RequestInit = { method: req.method, headers, redirect: "manual" };
  if (req.method !== "GET" && req.method !== "HEAD") {
    const body = await req.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "upstream_unreachable", detail: String(err) }),
      { status: 502, headers: { ...cors, "content-type": "application/json; charset=utf-8" } },
    );
  }

  const out = new Headers();
  for (const [k, v] of upstream.headers.entries()) {
    if (!SKIP_RES_HEADERS.has(k.toLowerCase())) out.set(k, v);
  }
  for (const [k, v] of Object.entries(cors)) out.set(k, v);
  out.set("x-ckapi-path", path);

  return new Response(upstream.body, { status: upstream.status, headers: out });
});
