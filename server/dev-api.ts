import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect, Plugin, PreviewServer, ViteDevServer } from "vite";
import type { ApiResult } from "./dispatch.js";
import { routeApi } from "./dispatch.js";
import { readJson } from "./registrations.js";

function write(res: ServerResponse, result: ApiResult) {
  if (result.cookies?.length) {
    res.setHeader("Set-Cookie", result.cookies.length === 1 ? result.cookies[0]! : result.cookies);
  }
  res.statusCode = result.status;
  if (result.status === 204) {
    res.end();
    return;
  }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(result.body));
}

const middleware: Connect.NextHandleFunction = async (req, res, next) => {
  const host = req.headers.host || "localhost";
  const url = new URL(req.url || "/", `http://${host}`);
  if (!url.pathname.startsWith("/api/")) {
    next();
    return;
  }

  let body: unknown = {};
  if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS") {
    try {
      body = await readJson(req);
    } catch {
      write(res, { status: 400, body: { error: "Invalid request." } });
      return;
    }
  }

  const nodeReq = req as IncomingMessage;
  const result = await routeApi({
    method: req.method || "GET",
    path: url.pathname,
    query: url.searchParams,
    body,
    cookieHeader: typeof req.headers.cookie === "string" ? req.headers.cookie : undefined,
    authorization: typeof req.headers.authorization === "string" ? req.headers.authorization : undefined,
    forwardedProto: req.headers["x-forwarded-proto"],
    ip: req.headers["x-forwarded-for"] || nodeReq.socket?.remoteAddress,
  });

  if (!result) {
    next();
    return;
  }
  write(res, result);
};

function attach(server: ViteDevServer | PreviewServer) {
  server.middlewares.use(middleware);
}

export function registerApi(): Plugin {
  return {
    name: "landfest-register-api",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
