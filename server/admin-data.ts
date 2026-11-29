import type { Document, WithId } from "mongodb";
import { getDb, loadDriver } from "./mongo.js";
import { COLLECTIONS, type Role } from "./registrations.js";

export type RegistrationRow = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  note: string;
  createdAt: string;
};

export type AdminStats = {
  total: number;
  consultants: number;
  buyers: number;
};

function asRow(doc: WithId<Document>, role: Role): RegistrationRow {
  const created = doc.createdAt instanceof Date ? doc.createdAt : new Date(String(doc.createdAt ?? Date.now()));
  return {
    id: String(doc._id),
    role: doc.role === "buyer" || doc.role === "consultant" ? doc.role : role,
    name: typeof doc.name === "string" ? doc.name : "",
    email: typeof doc.email === "string" ? doc.email : "",
    phone: typeof doc.phone === "string" ? doc.phone : "",
    note: typeof doc.note === "string" ? doc.note : "",
    createdAt: created.toISOString(),
  };
}

async function loadRole(role: Role) {
  const db = await getDb();
  const docs = await db.collection(COLLECTIONS[role]).find({}).sort({ createdAt: -1 }).limit(2000).toArray();
  return docs.map((doc) => asRow(doc, role));
}

export async function listRegistrations(role: "all" | Role, q: string) {
  const consultants = await loadRole("consultant");
  const buyers = await loadRole("buyer");
  const stats: AdminStats = {
    consultants: consultants.length,
    buyers: buyers.length,
    total: consultants.length + buyers.length,
  };

  let rows = role === "consultant" ? consultants : role === "buyer" ? buyers : [...consultants, ...buyers];
  rows.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  const needle = q.trim().toLowerCase();
  if (needle) {
    rows = rows.filter((row) =>
      [row.name, row.email, row.phone, row.note, row.role].join(" ").toLowerCase().includes(needle),
    );
  }

  return { stats, rows };
}

export async function deleteRegistration(id: string, role: Role) {
  const { ObjectId } = await loadDriver();
  if (!ObjectId.isValid(id)) return false;
  const db = await getDb();
  const result = await db.collection(COLLECTIONS[role]).deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount === 1;
}
