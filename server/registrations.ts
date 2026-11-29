import { getDb } from "./mongo.js";

export type Role = "consultant" | "buyer";

export type RegisterBody = {
  role?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  note?: unknown;
};

export type RegisterResult =
  | { ok: true; status: 201 }
  | { ok: false; status: number; error: string; fields?: Record<string, string> };

export const COLLECTIONS: Record<Role, string> = {
  consultant: "consultants",
  buyer: "buyers",
};

function asString(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function createRegistration(body: RegisterBody, forcedRole?: Role): Promise<RegisterResult> {
  const rawRole = forcedRole ?? body.role;
  const role: Role | "" = rawRole === "buyer" || rawRole === "consultant" ? rawRole : "";
  const name = asString(body.name, 80);
  const email = asString(body.email, 120).toLowerCase();
  const phone = asString(body.phone, 30);
  const note = asString(body.note, 500);

  const fields: Record<string, string> = {};
  if (!role) fields.role = "Choose consultant or buyer.";
  if (name.length < 2) fields.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = "Enter a valid email address.";
  if (phone.replace(/\D/g, "").length < 10) fields.phone = "Enter a valid phone number.";
  if (Object.keys(fields).length) {
    return { ok: false, status: 400, error: "Please check the form.", fields };
  }

  try {
    const database = await getDb();
    await database.collection(COLLECTIONS[role as Role]).insertOne({
      name,
      email,
      phone,
      note: note || undefined,
      role,
      createdAt: new Date(),
      source: "phlandfest.com",
    });
    return { ok: true, status: 201 };
  } catch (err) {
    console.error("register failed", err instanceof Error ? err.message : "unknown");
    return { ok: false, status: 500, error: "Could not save your registration. Please try again." };
  }
}

export function readJson(req: NodeJS.ReadableStream, max = 32_000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > max) {
        reject(new Error("too large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("invalid json"));
      }
    });
    req.on("error", reject);
  });
}
