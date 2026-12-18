import { and, asc, eq, gt } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { SessionStatus } from "../../lib/session-schema.ts";
import type * as schema from "../db/schema.ts";
import { experiences, sessions } from "../db/schema.ts";
import { seatsBySession } from "./seat-ledger.ts";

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
  const seatsById = await seatsBySession(
    db,
    rows.map((row) => row.id),
    now,
  );
  return rows.map((row) => {
    const { seatsLeft, status } = seatsById.get(row.id) ?? {
      seatsLeft: 0,
      status: "full" as const,
    };
    return { ...row, seatsLeft, status };
  });
}
