import { Pool } from "pg";
import { testDatabaseUrl } from "../scripts/test-database";

export default async function globalSetup() {
  const response = await fetch(
    "http://localhost:3100/api/cron/schedule-sessions",
    { headers: { authorization: "Bearer e2e-cron-secret" } },
  );
  if (!response.ok) {
    throw new Error(`Could not schedule Sessions for e2e: ${response.status}`);
  }

  const pool = new Pool({ connectionString: testDatabaseUrl("miette_e2e") });
  try {
    await pool.query("update sessions set offline_seats = 0");
  } finally {
    await pool.end();
  }
}
