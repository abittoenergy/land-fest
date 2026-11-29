import type { MongoClient } from "mongodb";

type Driver = typeof import("mongodb");

const g = globalThis as typeof globalThis & {
  __lfestDriver?: Promise<Driver>;
  __lfestMongo?: Promise<MongoClient>;
};

function asDriver(mod: unknown): Driver {
  const rec = mod as { MongoClient?: unknown; default?: { MongoClient?: unknown } };
  if (typeof rec.MongoClient === "function") return rec as Driver;
  if (typeof rec.default?.MongoClient === "function") return rec.default as Driver;
  throw new Error("mongodb driver failed to load");
}

export function loadDriver() {
  if (!g.__lfestDriver) {
    g.__lfestDriver = import("mongodb").then(asDriver);
  }
  return g.__lfestDriver;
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

export async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Missing MONGODB_URI");
  if (!g.__lfestMongo) {
    const { MongoClient } = await loadDriver();
    const client = new MongoClient(normalizeUri(uri), {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
    });
    g.__lfestMongo = client.connect();
  }
  const client = await g.__lfestMongo;
  return client.db();
}
