import { isHttps, login, logout, readSession } from "./auth.js";
import type { RegisterBody, Role } from "./registrations.js";

export type ApiResult = {
  status: number;
  body: unknown;
  cookies?: string[];
};

export type ApiCtx = {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
  cookieHeader?: string;
  authorization?: string;
  forwardedProto?: string | string[];
  ip?: string | string[];
};

function ipOf(ip?: string | string[]) {
  const raw = Array.isArray(ip) ? ip[0] : ip;
  return (raw ?? "unknown").split(",")[0]?.trim() || "unknown";
}

function asRole(value: unknown): Role | "" {
  return value === "consultant" || value === "buyer" ? value : "";
}

export async function routeApi(ctx: ApiCtx): Promise<ApiResult | null> {
  const method = ctx.method.toUpperCase();
  const path = ctx.path.replace(/\/+$/, "") || "/";
  const secure = isHttps(ctx.forwardedProto);
  const authed = readSession(ctx.cookieHeader, ctx.authorization);

  if (path === "/api/register" || path === "/api/register/consultant" || path === "/api/register/buyer") {
    if (method === "OPTIONS") return { status: 204, body: {} };
    if (method !== "POST") return { status: 405, body: { error: "Method not allowed" } };
    const forced = path.endsWith("/consultant") ? "consultant" : path.endsWith("/buyer") ? "buyer" : undefined;
    const { createRegistration } = await import("./registrations.js");
    const result = await createRegistration((ctx.body ?? {}) as RegisterBody, forced);
    if (result.ok) return { status: 201, body: { ok: true } };
    return { status: result.status, body: { error: result.error, fields: result.fields } };
  }

  if (!path.startsWith("/api/admin")) return null;

  if (method === "OPTIONS") return { status: 204, body: {} };

  if (path === "/api/admin/login") {
    if (method !== "POST") return { status: 405, body: { error: "Method not allowed" } };
    const password = ctx.body && typeof ctx.body === "object" && "password" in ctx.body ? (ctx.body as { password?: unknown }).password : "";
    return login(password, ipOf(ctx.ip), secure);
  }

  if (path === "/api/admin/logout") {
    if (method !== "POST") return { status: 405, body: { error: "Method not allowed" } };
    return logout(secure);
  }

  if (path === "/api/admin/session") {
    if (method !== "GET") return { status: 405, body: { error: "Method not allowed" } };
    if (!process.env.ADMIN_PASSWORD) return { status: 503, body: { error: "Admin is not configured." } };
    if (!authed) return { status: 401, body: { error: "Sign in required." } };
    return { status: 200, body: { ok: true } };
  }

  if (path === "/api/admin/registrations") {
    if (!process.env.ADMIN_PASSWORD) return { status: 503, body: { error: "Admin is not configured." } };
    if (!authed) return { status: 401, body: { error: "Sign in required." } };

    if (method === "GET") {
      const roleParam = ctx.query.get("role");
      const role = roleParam === "consultant" || roleParam === "buyer" ? roleParam : "all";
      const q = ctx.query.get("q") ?? "";
      try {
        const { listRegistrations } = await import("./admin-data.js");
        const data = await listRegistrations(role, q);
        return { status: 200, body: { ok: true, ...data } };
      } catch (err) {
        console.error("admin list failed", err instanceof Error ? err.message : "unknown");
        return { status: 500, body: { error: "Could not load registrations." } };
      }
    }

    if (method === "DELETE") {
      const body = (ctx.body ?? {}) as { id?: unknown; role?: unknown };
      const role = asRole(body.role);
      const id = typeof body.id === "string" ? body.id : "";
      if (!role || !id) return { status: 400, body: { error: "Missing registration." } };
      try {
        const { deleteRegistration } = await import("./admin-data.js");
        const ok = await deleteRegistration(id, role);
        if (!ok) return { status: 404, body: { error: "Registration not found." } };
        return { status: 200, body: { ok: true } };
      } catch (err) {
        console.error("admin delete failed", err instanceof Error ? err.message : "unknown");
        return { status: 500, body: { error: "Could not remove that registration." } };
      }
    }

    return { status: 405, body: { error: "Method not allowed" } };
  }

  return { status: 404, body: { error: "Not found" } };
}
