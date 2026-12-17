import { deleteAbandonedHolds } from "../../../../server/booking/delete-abandoned-holds.ts";
import { adjustOfflineSeats } from "../../../../server/booking/offline-seats.ts";
import {
  scheduleUpcomingSessions,
  syncExperiences,
} from "../../../../server/booking/schedule-sessions.ts";
import { isAuthorizedCron } from "../../../../server/cron/authorize.ts";
import { getDb } from "../../../../server/db/index.ts";
import { deletePastRateLimits } from "../../../../server/rate-limit.ts";

export async function GET(request: Request) {
  if (
    !isAuthorizedCron(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    if (!process.env.CRON_SECRET) console.error("CRON_SECRET is not set");
    return new Response(null, { status: 401 });
  }
  try {
    const db = getDb();
    await deleteAbandonedHolds(db, new Date());
    await deletePastRateLimits(db, new Date());
    await syncExperiences(db);
    const created = await scheduleUpcomingSessions(db, new Date(), Math.random);
    await adjustOfflineSeats(db, new Date(), Math.random);
    return Response.json({ created });
  } catch (error) {
    console.error(
      "Cron schedule-sessions failed:",
      error instanceof Error ? error.message : error,
    );
    return new Response(null, { status: 500 });
  }
}
