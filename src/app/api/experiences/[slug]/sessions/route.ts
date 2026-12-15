import { connection } from "next/server";
import { experiences } from "../../../../../content/experiences.ts";
import { toSessionSummary } from "../../../../../lib/session-schema.ts";
import { listUpcomingSessions } from "../../../../../server/booking/upcoming-sessions.ts";
import { getDb } from "../../../../../server/db/index.ts";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/experiences/[slug]/sessions">,
) {
  await connection();
  const { slug } = await params;
  const experience = experiences.find((candidate) => candidate.slug === slug);
  if (!experience) {
    return new Response(null, { status: 404 });
  }
  const upcoming = await listUpcomingSessions(
    getDb(),
    new Date(),
    experience.id,
  );
  return Response.json(
    { sessions: upcoming.map(toSessionSummary) },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    },
  );
}
