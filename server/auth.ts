import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "lfest_admin";
const WEEK = 7 * 24 * 60 * 60;

const attempts = new Map<string, { n: number; reset: number }>();

function secret() {
  const password = process.env.ADMIN_PASSWORD ?? "";
  return createHmac("sha256", "ph-land-fest-admin").update(password).digest("hex");
}

function sha(value: string) {
  return createHash("sha256").update(value).digest();
}

function equal(a: string, b: string) {
  const left = sha(a);
  const right = sha(b);
  return timingSafeEqual(left, right);
}

export function parseCookies(header?: string) {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const val = part.slice(i + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function sign(exp: number) {
  const payload = String(exp);
  const sig = createHmac("sha256", secret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function cookieHeader(token: string, maxAge: number, secure: boolean) {
  const parts = [
    `${COOKIE}=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function isHttps(proto?: string | string[]) {
  const value = Array.isArray(proto) ? proto[0] : proto;
  return value === "https";
}

export function verifyToken(token?: string) {
  if (!token || !process.env.ADMIN_PASSWORD) return false;
  const i = token.indexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = createHmac("sha256", secret()).update(payload).digest("hex");
  return equal(sig, expected);
}

export function readSession(cookieHeader?: string, authorization?: string) {
  const bearer = authorization?.replace(/^Bearer\s+/i, "").trim();
  return verifyToken(bearer) || verifyToken(parseCookies(cookieHeader)[COOKIE]);
}

export function throttle(ip: string) {
  const now = Date.now();
  const row = attempts.get(ip);
  if (!row || now > row.reset) {
    attempts.set(ip, { n: 1, reset: now + 15 * 60 * 1000 });
    return true;
  }
  if (row.n >= 8) return false;
  row.n += 1;
  return true;
}

export function clearThrottle(ip: string) {
  attempts.delete(ip);
}

export function login(password: unknown, ip: string, secure: boolean) {
  if (!process.env.ADMIN_PASSWORD) {
    return { status: 503 as const, body: { error: "Admin is not configured." } };
  }
  if (!throttle(ip)) {
    return { status: 429 as const, body: { error: "Too many attempts. Try again in a few minutes." } };
  }
  if (typeof password !== "string" || password.length < 1 || password.length > 200) {
    return { status: 400 as const, body: { error: "Enter the admin password." } };
  }
  if (!equal(password, process.env.ADMIN_PASSWORD)) {
    return { status: 401 as const, body: { error: "Wrong password." } };
  }
  clearThrottle(ip);
  const token = sign(Date.now() + WEEK * 1000);
  return {
    status: 200 as const,
    body: { ok: true, token },
    cookies: [cookieHeader(token, WEEK, secure)],
  };
}

export function logout(secure: boolean) {
  return {
    status: 200 as const,
    body: { ok: true },
    cookies: [cookieHeader("", 0, secure)],
  };
}
