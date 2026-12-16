import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { syncExperiences } from "../../../../../server/booking/schedule-sessions.ts";
import * as schema from "../../../../../server/db/schema.ts";
import { sessions } from "../../../../../server/db/schema.ts";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../../../server/db/index.ts", () => ({ getDb: () => db }));

const { GET } = await import("./route.ts");

const HOUR = 60 * 60 * 1000;

function call(slug: string) {
  return GET(new Request(`http://localhost/api/experiences/${slug}/sessions`), {
    params: Promise.resolve({ slug }),
  });
}

function sessionRow(experienceId: string, startsAt: Date) {
  return {
    experienceId,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 2 * HOUR),
    priceInPaise: 120000,
    seats: 12,
  };
}

beforeEach(async () => {
  await db.delete(sessions);
  await syncExperiences(db);
});

afterEach(() => db.delete(sessions));

afterAll(() => pool.end());

describe("GET /api/experiences/[slug]/sessions", () => {
  it("returns 404 for an unknown slug", async () => {
    const response = await call("no-such-experience");
    expect(response.status).toBe(404);
  });

  it("returns an empty list for a known Experience with no Sessions", async () => {
    const response = await call("riso-poster-night");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sessions: [] });
  });

  it("returns only that Experience's upcoming Sessions, with no extra fields", async () => {
    const soon = new Date(Date.now() + 24 * HOUR);
    const past = new Date(Date.now() - 24 * HOUR);
    await db
      .insert(sessions)
      .values([
        sessionRow("exp_riso_poster", soon),
        sessionRow("exp_riso_poster", past),
        sessionRow("exp_pocket_zine", soon),
      ]);

    const response = await call("riso-poster-night");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      sessions: [
        {
          id: expect.any(String),
          startsAt: soon.toISOString(),
          endsAt: new Date(soon.getTime() + 2 * HOUR).toISOString(),
          priceInPaise: 120000,
          seatsLeft: 12,
          status: "available",
        },
      ],
    });
  });
});
