import { routeApi } from "../../server/dispatch";

type VercelReq = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
};

type VercelRes = {
  setHeader: (name: string, value: string | string[]) => void;
  status: (code: number) => { json: (body: unknown) => void };
};

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  const action = first(req.query?.action) ?? "";
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query ?? {})) {
    if (key === "action") continue;
    const item = first(value);
    if (item) query.set(key, item);
  }

  const result = await routeApi({
    method: req.method || "GET",
    path: `/api/admin/${action}`,
    query,
    body: req.body ?? {},
    cookieHeader: first(req.headers.cookie) ?? first(req.headers.Cookie),
    authorization: first(req.headers.authorization) ?? first(req.headers.Authorization),
    forwardedProto: req.headers["x-forwarded-proto"],
    ip: req.headers["x-forwarded-for"],
  });

  const out = result ?? { status: 404, body: { error: "Not found" } };
  if (out.cookies?.[0]) res.setHeader("Set-Cookie", out.cookies[0]);
  res.status(out.status).json(out.body ?? {});
}
