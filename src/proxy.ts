import { type NextRequest, NextResponse } from "next/server";
import { experiences } from "@/content/experiences";
import { listScheduledExperienceIds } from "@/server/booking/upcoming-sessions";
import { getDb } from "@/server/db";

export async function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  const experience = experiences.find((candidate) => candidate.slug === slug);
  if (experience) {
    try {
      const { inRotation } = await listScheduledExperienceIds(
        getDb(),
        new Date(),
      );
      if (inRotation.includes(experience.id)) return NextResponse.next();
    } catch (error) {
      console.error(
        "Rotation check failed:",
        error instanceof Error ? error.message : error,
      );
      return NextResponse.next();
    }
  }
  return NextResponse.rewrite(new URL("/experience-not-found", request.url));
}

export const config = { matcher: "/experiences/:slug([^./]+)" };
