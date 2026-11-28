import { createRegistration, type RegisterBody, type Role } from "./registrations";

type VercelReq = { method?: string; body?: unknown };
type VercelRes = {
  status: (n: number) => VercelRes;
  json: (b: unknown) => void;
};

export function vercelRegister(forced?: Role) {
  return async function handler(req: VercelReq, res: VercelRes) {
    if (req.method === "OPTIONS") {
      res.status(204).json({});
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    const body = (req.body ?? {}) as RegisterBody;
    const result = await createRegistration(body, forced);
    if (result.ok) {
      res.status(201).json({ ok: true });
      return;
    }
    res.status(result.status).json({ error: result.error, fields: result.fields });
  };
}
