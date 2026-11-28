import type { ServerResponse } from "node:http";
import type { Connect, Plugin, PreviewServer, ViteDevServer } from "vite";
import { createRegistration, readJson, type Role } from "./registrations";

const ROUTES: Record<string, Role | undefined> = {
  "/api/register": undefined,
  "/api/register/consultant": "consultant",
  "/api/register/buyer": "buyer",
};

function json(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  if (status === 204) {
    res.end();
    return;
  }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

const middleware: Connect.NextHandleFunction = async (req, res, next) => {
  const url = (req.url ?? "").split("?")[0];
  if (!(url in ROUTES)) {
    next();
    return;
  }
  if (req.method === "OPTIONS") {
    json(res, 204, null);
    return;
  }
  if (req.method !== "POST") {
    json(res, 405, { error: "Method not allowed" });
    return;
  }
  try {
    const body = await readJson(req);
    const result = await createRegistration(body, ROUTES[url]);
    json(res, result.ok ? 201 : result.status, result.ok ? { ok: true } : { error: result.error, fields: result.fields });
  } catch {
    json(res, 400, { error: "Invalid request." });
  }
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
