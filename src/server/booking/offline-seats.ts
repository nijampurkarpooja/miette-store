import { asc, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema.ts";
import { sessions } from "../db/schema.ts";
import { SCHEDULER_LOCK_KEY } from "./schedule-sessions.ts";
import { takenSeatsBySession } from "./taken-seats.ts";

const SOLD_OUT_CHANCE = 0.25;
const MAX_FIRST_OFFLINE_SEATS = 8;
const RELEASE_CHANCE = 0.1;
const FILL_CHANCE = 0.1;
const MAX_DAILY_CHANGE = 3;

function upTo(max: number, random: () => number): number {
  return Math.floor(random() * (max + 1));
}

export function nextOfflineSeats(
  current: number,
  capacity: number,
  random: () => number,
): number {
  if (current === 0) {
    return random() < SOLD_OUT_CHANCE
      ? capacity
      : upTo(Math.min(MAX_FIRST_OFFLINE_SEATS, capacity), random);
  }
  const roll = random();
  if (roll >= RELEASE_CHANCE + FILL_CHANCE) return current;
  const change = 1 + upTo(MAX_DAILY_CHANGE - 1, random);
  return roll < RELEASE_CHANCE
    ? Math.max(0, current - change)
    : Math.min(capacity, current + change);
}

export async function adjustOfflineSeats(
  db: NodePgDatabase<typeof schema>,
  now: Date,
  random: () => number,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${SCHEDULER_LOCK_KEY})`);

    const upcoming = await tx
      .select({
        id: sessions.id,
        seats: sessions.seats,
        offlineSeats: sessions.offlineSeats,
      })
      .from(sessions)
      .where(gt(sessions.startsAt, now))
      .orderBy(asc(sessions.startsAt))
      .for("update");

    const taken = await takenSeatsBySession(
      tx,
      upcoming.map((session) => session.id),
      now,
    );

    const adjusted = upcoming.map(({ seats, ...session }) => {
      const capacity = Math.max(0, seats - (taken.get(session.id) ?? 0));
      return {
        ...session,
        capacity,
        next: nextOfflineSeats(session.offlineSeats, capacity, random),
      };
    });

    const withOpenSeats = adjusted.filter((session) => session.capacity > 0);
    if (!withOpenSeats.some((session) => session.next === session.capacity)) {
      const notReleased = withOpenSeats.filter(
        (session) => session.next >= session.offlineSeats,
      );
      const soldOut = notReleased[upTo(notReleased.length - 1, random)];
      if (soldOut) soldOut.next = soldOut.capacity;
    }

    for (const session of adjusted) {
      if (session.next === session.offlineSeats) continue;
      await tx
        .update(sessions)
        .set({ offlineSeats: session.next })
        .where(eq(sessions.id, session.id));
    }
  });
}
