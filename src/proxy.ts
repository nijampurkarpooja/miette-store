import { type NextRequest, NextResponse } from "next/server";
import { experiences } from "@/content/experiences";
import { isExperienceReachable } from "@/server/booking/rotation";
import { getDb } from "@/server/db";

export async function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  const experience = experiences.find((candidate) => candidate.slug === slug);
  if (
    experience &&
    (await isExperienceReachable(getDb, experience.id, new Date()))
  ) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL("/experience-not-found", request.url));
}

export const config = { matcher: "/experiences/:slug([^./]+)" };
