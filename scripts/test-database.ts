import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

type TestDatabase = "miette_test" | "miette_e2e";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function baseUrl() {
  return new URL(
    process.env.DATABASE_URL ??
      "postgres://postgres:postgres@localhost:5433/miette",
  );
}

export function testDatabaseUrl(name: TestDatabase) {
  const url = baseUrl();
  url.pathname = `/${name}`;
  return url.toString();
}

export async function resetTestDatabase(name: TestDatabase) {
  const base = baseUrl();
  if (!LOCAL_HOSTS.has(base.hostname)) {
    throw new Error(
      `Refusing to reset a database on ${base.hostname}: tests run only against localhost`,
    );
  }
  if (base.search) {
    throw new Error("DATABASE_URL must not carry query parameters in tests");
  }
  if (base.pathname === `/${name}`) {
    throw new Error(`DATABASE_URL must not point at ${name} itself`);
  }

  const admin = new Pool({ connectionString: base.toString() });
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }

  const pool = new Pool({ connectionString: testDatabaseUrl(name) });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}
