import {
  scheduleUpcomingSessions,
  syncExperiences,
} from "../../../../server/booking/schedule-sessions.ts";
import { isAuthorizedCron } from "../../../../server/cron/authorize.ts";
import { getDb } from "../../../../server/db/index.ts";

export async function GET(request: Request) {
  if (
    !isAuthorizedCron(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    return new Response(null, { status: 401 });
  }
  const db = getDb();
  await syncExperiences(db);
  const created = await scheduleUpcomingSessions(db, new Date(), Math.random);
  return Response.json({ created });
}
