import { MongoClient } from "mongodb";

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

const COLLECTIONS: Record<Role, string> = {
  consultant: "consultants",
  buyer: "buyers",
};

const g = globalThis as typeof globalThis & {
  __lfestMongo?: Promise<MongoClient>;
};

function asString(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function normalizeUri(uri: string) {
  const m = /^(mongodb(?:\+srv)?:\/\/)([^/@]+):([^/@]+)@(.+)$/.exec(uri);
  if (!m) return uri;
  const [, proto, user, pass, rest] = m;
  const decode = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  return `${proto}${encodeURIComponent(decode(user))}:${encodeURIComponent(decode(pass))}@${rest}`;
}

async function db() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Missing MONGODB_URI");
  if (!g.__lfestMongo) {
    const client = new MongoClient(normalizeUri(uri), { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    g.__lfestMongo = client.connect();
  }
  const client = await g.__lfestMongo;
  return client.db();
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
    const database = await db();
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

export function readJson(req: NodeJS.ReadableStream, max = 32_000): Promise<RegisterBody> {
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
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as RegisterBody);
      } catch {
        reject(new Error("invalid json"));
      }
    });
    req.on("error", reject);
  });
}
