import { connection } from "next/server";
import { experiences } from "@/content/experiences";
import { listScheduledExperienceIds } from "@/server/booking/upcoming-sessions";
import { getDb } from "@/server/db";
import { CraftPills } from "./craft-filter";

export async function AvailableCraftPills() {
  await connection();
  const { everScheduled } = await listScheduledExperienceIds(
    getDb(),
    new Date(),
  ).catch((error: unknown) => {
    console.error("Could not load scheduled Experiences", error);
    return { everScheduled: [] as string[] };
  });
  const available = experiences
    .filter((experience) => everScheduled.includes(experience.id))
    .map((experience) => experience.craft);
  return <CraftPills available={available} />;
}
