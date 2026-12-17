import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { SessionStatus } from "../../lib/session-schema.ts";
import type * as schema from "../db/schema.ts";
import { experiences, sessions } from "../db/schema.ts";
import { seatsAvailable, sessionStatus } from "./availability.ts";
import { takenSeatsBySession } from "./taken-seats.ts";

const MAX_UPCOMING_SESSIONS = 24;

export type UpcomingSession = {
  id: string;
  experienceId: string;
  startsAt: Date;
  endsAt: Date;
  priceInPaise: number;
  seatsLeft: number;
  status: SessionStatus;
};

export async function listUpcomingSessions(
  db: NodePgDatabase<typeof schema>,
  now: Date,
  experienceId?: string,
): Promise<UpcomingSession[]> {
  const rows = await db
    .select({
      id: sessions.id,
      experienceId: sessions.experienceId,
      startsAt: sessions.startsAt,
      endsAt: sessions.endsAt,
      priceInPaise: sessions.priceInPaise,
      seats: sessions.seats,
      offlineSeats: sessions.offlineSeats,
    })
    .from(sessions)
    .innerJoin(experiences, eq(sessions.experienceId, experiences.id))
    .where(
      and(
        gt(sessions.startsAt, now),
        experienceId ? eq(sessions.experienceId, experienceId) : undefined,
      ),
    )
    .orderBy(asc(sessions.startsAt))
    .limit(MAX_UPCOMING_SESSIONS);
  const taken = await takenSeatsBySession(
    db,
    rows.map((row) => row.id),
    now,
  );
  return rows.map(({ seats, offlineSeats, ...row }) => {
    const seatsLeft = seatsAvailable(
      {
        startsAt: row.startsAt,
        seats,
        offlineSeats,
        takenSeats: taken.get(row.id) ?? 0,
      },
      now,
    );
    return {
      ...row,
      seatsLeft,
      status: sessionStatus({ startsAt: row.startsAt, seatsLeft }, now),
    };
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
