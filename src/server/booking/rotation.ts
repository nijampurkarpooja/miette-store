import { desc, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { experiences as contentExperiences } from "../../content/experiences.ts";
import type * as schema from "../db/schema.ts";
import { experiences, sessions } from "../db/schema.ts";
import { planSessionStarts, SESSION_DURATION_MS } from "./rotation-slots.ts";

export const UPCOMING_SESSION_COUNT = 5;
export const SEATS_PER_SESSION = 12;
const PARKED_POSITION_OFFSET = 1_000_000;
const ROTATION_LOCK_KEY = 5_000_001;

export async function lockRotation(
  tx: Pick<NodePgDatabase<typeof schema>, "execute">,
): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(${ROTATION_LOCK_KEY})`);
}

export async function syncExperiences(
  db: NodePgDatabase<typeof schema>,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(experiences).set({
      slug: sql`'unsynced:' || ${experiences.id}`,
      rotationPosition: sql`${experiences.rotationPosition} + ${PARKED_POSITION_OFFSET}`,
    });
    await tx
      .insert(experiences)
      .values(
        contentExperiences.map(
          ({ id, slug, title, priceInPaise, rotationPosition }) => ({
            id,
            slug,
            title,
            priceInPaise,
            rotationPosition,
          }),
        ),
      )
      .onConflictDoUpdate({
        target: experiences.id,
        set: {
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          priceInPaise: sql`excluded.price_in_paise`,
          rotationPosition: sql`excluded.rotation_position`,
        },
      });
  });
}

export async function scheduleUpcomingSessions(
  db: NodePgDatabase<typeof schema>,
  now: Date,
  random: () => number,
): Promise<number> {
  return db.transaction(async (tx) => {
    await lockRotation(tx);

    const [{ upcoming }] = await tx
      .select({ upcoming: sql<number>`count(*)::int` })
      .from(sessions)
      .where(gt(sessions.startsAt, now));
    const missing = UPCOMING_SESSION_COUNT - upcoming;
    if (missing <= 0) return 0;

    const rotation = [...contentExperiences].sort(
      (a, b) => a.rotationPosition - b.rotationPosition,
    );
    if (rotation.length === 0) {
      throw new Error("Cannot schedule Sessions: no Experiences in content");
    }

    const [latest] = await tx
      .select({
        startsAt: sessions.startsAt,
        rotationPosition: experiences.rotationPosition,
      })
      .from(sessions)
      .innerJoin(experiences, eq(experiences.id, sessions.experienceId))
      .orderBy(desc(sessions.startsAt))
      .limit(1);
    const nextIndex = latest
      ? rotation.findIndex(
          ({ rotationPosition }) => rotationPosition > latest.rotationPosition,
        )
      : 0;
    const firstIndex = Math.max(nextIndex, 0);

    const starts = planSessionStarts(
      latest?.startsAt ?? null,
      now,
      missing,
      random,
    );
    await tx.insert(sessions).values(
      starts.map((startsAt, offset) => {
        const experience = rotation[(firstIndex + offset) % rotation.length];
        return {
          experienceId: experience.id,
          startsAt,
          endsAt: new Date(startsAt.getTime() + SESSION_DURATION_MS),
          priceInPaise: experience.priceInPaise,
          seats: SEATS_PER_SESSION,
        };
      }),
    );
    return starts.length;
  });
}

export async function listScheduledExperienceIds(
  db: NodePgDatabase<typeof schema>,
  now: Date,
): Promise<{ inRotation: string[]; everScheduled: string[] }> {
  const rows = await db
    .select({
      id: sessions.experienceId,
      upcoming: sql<boolean>`bool_or(${sessions.startsAt} > ${now})`,
    })
    .from(sessions)
    .groupBy(sessions.experienceId);
  return {
    inRotation: rows.filter((row) => row.upcoming).map((row) => row.id),
    everScheduled: rows.map((row) => row.id),
  };
}

export async function isExperienceReachable(
  getDb: () => NodePgDatabase<typeof schema>,
  experienceId: string,
  now: Date,
): Promise<boolean> {
  try {
    const { inRotation } = await listScheduledExperienceIds(getDb(), now);
    return inRotation.includes(experienceId);
  } catch (error) {
    console.error(
      "Rotation check failed:",
      error instanceof Error ? error.message : error,
    );
    return true;
  }
}
