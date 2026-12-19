import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import type { Pool } from "pg";

type Rows = { rows: unknown[] };
export type Run = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

// Demo mode: an in-memory database with invented data and no login. Only on your own PC,
// and never when a real database is configured or on a hosted server.
export const isDemo = () => process.env.CRM_DEMO === "1" && !process.env.DATABASE_URL && !process.env.VERCEL;

const store = globalThis as unknown as { __pool?: Pool; __demo?: Promise<PGlite> };

async function pool() {
  if (store.__pool) return store.__pool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See README.md.");
  const { Pool } = await import("pg");
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n");
  store.__pool ??= new Pool({
    connectionString: url, max: 4, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 6_000,
    ssl: ca ? { ca } : { rejectUnauthorized: false },
  });
  return store.__pool;
}

const demo = () =>
  (store.__demo ??= (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite();
    for (const f of ["supabase/migrations/0001_init.sql", "supabase/migrations/0002_money_files.sql", "supabase/demo-seed.sql"]) {
      await db.exec(await readFile(join(/* turbopackIgnore: true */ process.cwd(), f), "utf8"));
    }
    return db;
  })());

const runner = (c: { query: (t: string, p?: unknown[]) => Promise<unknown> }): Run =>
  async <T,>(text: string, params: unknown[] = []) => ((await c.query(text, params)) as Rows).rows as T[];

export const q: Run = async (text, params) => runner(isDemo() ? await demo() : await pool())(text, params);

/** Runs everything in one transaction: all of it is saved, or none of it. */
export async function tx<T>(fn: (run: Run) => Promise<T>): Promise<T> {
  if (isDemo()) return (await demo()).transaction((t) => fn(runner(t))) as Promise<T>;
  const c = await (await pool()).connect();
  try {
    await c.query("begin");
    const out = await fn(runner(c));
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
