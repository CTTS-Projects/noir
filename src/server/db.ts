import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import { mkdirSync } from "node:fs";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    session TEXT NOT NULL,
    detail TEXT,
    referrer TEXT,
    device TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS events_by_time ON events (created_at, type)`,
  `CREATE TABLE IF NOT EXISTS orders (
    ref TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    items TEXT NOT NULL,
    bottles INTEGER NOT NULL,
    occasion TEXT,
    goals TEXT NOT NULL DEFAULT '[]',
    has_profile INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'new',
    session TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS orders_by_time ON orders (created_at)`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    about TEXT NOT NULL,
    rating INTEGER NOT NULL,
    body TEXT NOT NULL,
    can_publish INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'new',
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS blends (
    slug TEXT PRIMARY KEY,
    available INTEGER NOT NULL,
    price_ngn INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS limits (key TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS limits_by_key ON limits (key, at)`,
];

const store = globalThis as unknown as { noirDb?: Promise<Client> };

async function connect() {
  const url = process.env.DATABASE_URL ?? "file:./data/noir.db";
  if (url.startsWith("file:")) mkdirSync("data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
  await client.batch(SCHEMA, "write");
  return client;
}

export function db() {
  store.noirDb ??= connect().catch((e) => {
    store.noirDb = undefined;
    throw e;
  });
  return store.noirDb;
}

export async function rows<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const r = await (await db()).execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]]))) as T[];
}

export async function run(sql: string, args: InValue[] = []) {
  return (await db()).execute({ sql, args });
}
