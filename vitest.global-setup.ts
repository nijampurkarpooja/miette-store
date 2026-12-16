import { resetTestDatabase, testDatabaseUrl } from "./scripts/test-database.ts";

export default async function setup() {
  await resetTestDatabase("miette_test");
  process.env.DATABASE_URL = testDatabaseUrl("miette_test");
}
