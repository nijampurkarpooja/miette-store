import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { experiences, sessions } from "../db/schema.ts";
import { seatsAvailable } from "./availability.ts";

const MAX_UPCOMING_SESSIONS = 24;

export type UpcomingSession = {
  id: string;
  experienceSlug: string;
  experienceTitle: string;
  startsAt: Date;
  endsAt: Date;
  priceInPaise: number;
  seatsLeft: number;
};

export async function listUpcomingSessions(
  db: NodePgDatabase<typeof schema>,
  now: Date,
  experienceSlug?: string,
): Promise<UpcomingSession[]> {
  const rows = await db
    .select({
      id: sessions.id,
      experienceSlug: experiences.slug,
      experienceTitle: experiences.title,
      startsAt: sessions.startsAt,
      endsAt: sessions.endsAt,
      priceInPaise: sessions.priceInPaise,
      seats: sessions.seats,
    })
    .from(sessions)
    .innerJoin(experiences, eq(sessions.experienceId, experiences.id))
    .where(
      and(
        gt(sessions.startsAt, now),
        experienceSlug ? eq(experiences.slug, experienceSlug) : undefined,
      ),
    )
    .orderBy(asc(sessions.startsAt))
    .limit(MAX_UPCOMING_SESSIONS);
  return rows.map(({ seats, ...row }) => ({
    ...row,
    seatsLeft: seatsAvailable({ startsAt: row.startsAt, seats }, now),
  }));
}

export async function listScheduledExperienceSlugs(
  db: NodePgDatabase<typeof schema>,
  now: Date,
): Promise<{ inRotation: string[]; everScheduled: string[] }> {
  const rows = await db
    .select({
      slug: experiences.slug,
      upcoming: sql<boolean>`bool_or(${sessions.startsAt} > ${now})`,
    })
    .from(sessions)
    .innerJoin(experiences, eq(sessions.experienceId, experiences.id))
    .groupBy(experiences.slug);
  return {
    inRotation: rows.filter((row) => row.upcoming).map((row) => row.slug),
    everScheduled: rows.map((row) => row.slug),
  };
}
