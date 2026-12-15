import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const TEST_DATABASE = "miette_test";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export default async function setup() {
  const base = new URL(
    process.env.DATABASE_URL ??
      "postgres://postgres:postgres@localhost:5433/miette",
  );
  if (!LOCAL_HOSTS.has(base.hostname)) {
    throw new Error(
      `Refusing to reset a database on ${base.hostname}: tests run only against localhost`,
    );
  }
  if (base.search) {
    throw new Error("DATABASE_URL must not carry query parameters in tests");
  }
  if (base.pathname === `/${TEST_DATABASE}`) {
    throw new Error(`DATABASE_URL must not point at ${TEST_DATABASE} itself`);
  }

  const admin = new Pool({ connectionString: base.toString() });
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${TEST_DATABASE}`);
  } finally {
    await admin.end();
  }

  const testUrl = new URL(base);
  testUrl.pathname = `/${TEST_DATABASE}`;
  process.env.DATABASE_URL = testUrl.toString();

  const pool = new Pool({ connectionString: testUrl.toString() });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}
