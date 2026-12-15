import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.ts";

export type Db = ReturnType<typeof createDb>;

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
  });
  pool.on("error", (error) => {
    console.error("Postgres pool error:", error.message);
  });
  return drizzle(pool, { schema, casing: "snake_case" });
}

const globalForDb = globalThis as { mietteDb?: Db };

export function getDb(): Db {
  globalForDb.mietteDb ??= createDb();
  return globalForDb.mietteDb;
}
