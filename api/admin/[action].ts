import { send, wrap } from "../../server/http.js";
import { routeApi } from "../../server/dispatch.js";

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default wrap(async function handler(req, res) {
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

  send(res, result ?? { status: 404, body: { error: "Not found" } });
});
