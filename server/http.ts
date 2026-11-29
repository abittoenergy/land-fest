import type { ApiResult } from "./dispatch.js";
import type { RegisterBody, Role } from "./registrations.js";

export type VercelReq = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
};

export type VercelRes = {
  setHeader: (name: string, value: string | string[]) => void;
  status: (code: number) => { json: (body: unknown) => void };
};

export function send(res: VercelRes, result: ApiResult) {
  if (result.cookies?.[0]) res.setHeader("Set-Cookie", result.cookies[0]);
  res.status(result.status).json(result.body ?? {});
}

export function wrap(fn: (req: VercelReq, res: VercelRes) => Promise<void>) {
  return async function handler(req: VercelReq, res: VercelRes) {
    try {
      await fn(req, res);
    } catch (err) {
      console.error("api failed", err instanceof Error ? err.stack ?? err.message : err);
      try {
        res.status(500).json({ error: "Server error." });
      } catch {
        /* response already started */
      }
    }
  };
}

export function vercelRegister(forced?: Role) {
  return wrap(async function handler(req, res) {
    if (req.method === "OPTIONS") {
      res.status(204).json({});
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    const { createRegistration } = await import("./registrations.js");
    const body = (req.body ?? {}) as RegisterBody;
    const result = await createRegistration(body, forced);
    if (result.ok) {
      res.status(201).json({ ok: true });
      return;
    }
    res.status(result.status).json({ error: result.error, fields: result.fields });
  });
}
