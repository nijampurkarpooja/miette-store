import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { experiences } from "@/content/experiences";
import { AvailableCraftPills } from "./available-craft-pills";
import { CraftFilter, CraftPills } from "./craft-filter";
import { SessionsBoundary } from "./sessions-boundary";
import {
  UpcomingSessions,
  UpcomingSessionsSkeleton,
} from "./upcoming-sessions";

export const metadata: Metadata = {
  title: "Experiences · Miette",
  description:
    "Small-group workshops around Miette's long table: printmaking, paper, clay and more. See upcoming Sessions.",
};

const tableHero = (() => {
  const hero = experiences[0]?.images.find((image) => image.role === "hero");
  if (!hero) throw new Error("Missing hero for the first Experience");
  return hero;
})();

export default function ExperiencesPage() {
  return (
    <CraftFilter>
      <section className="border-primary border-b-2 py-step-xl lg:py-step-2xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-step-xl px-step-md lg:px-step-xl">
          <div className="flex flex-wrap items-center justify-between gap-step-md">
            <p className="inline-flex items-center gap-step-sm font-mono text-label-sm uppercase">
              <Link
                href="/"
                className="text-primary hover:text-on-secondary-container"
              >
                Home
              </Link>
              <span aria-hidden="true" className="text-on-surface-variant">
                /
              </span>
              <span className="-rotate-1 bg-primary px-3 py-1 text-on-primary">
                03 · Experiences programme
              </span>
            </p>
            <span className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
              Winter programme
            </span>
          </div>
          <div className="grid grid-cols-1 items-center gap-step-xl md:grid-cols-12">
            <div className="flex flex-col gap-step-lg md:col-span-7">
              <span className="font-display text-headline-sm text-on-secondary-container italic">
                The Miette Playground
              </span>
              <h1 className="text-balance font-display text-display-xl-mobile text-primary lg:text-display-xl">
                Gather round &amp;{" "}
                <em className="font-normal text-secondary italic">
                  make something
                </em>{" "}
                by hand.
              </h1>
              <p className="max-w-prose text-pretty text-body-lg text-on-surface-variant">
                Small-group workshops around the long table. Pick an Experience,
                then a Session that suits you, and leave with something finished
                in your hands.
              </p>
              <Suspense fallback={<CraftPills available={[]} />}>
                <AvailableCraftPills />
              </Suspense>
            </div>
            <div className="md:col-span-5">
              <div className="ink-shadow-surface-variant rotate-1 border-2 border-primary bg-surface-container-lowest p-2.5">
                <Image
                  src={tableHero.path}
                  alt={tableHero.alt}
                  width={800}
                  height={600}
                  sizes="(min-width: 768px) 40vw, 100vw"
                  priority
                  className="aspect-[4/3] w-full border border-primary object-cover"
                />
                <p className="flex items-center justify-between pt-2 font-mono text-label-sm text-primary">
                  <span>THE LONG TABLE</span>
                  <span className="font-bold text-on-secondary-container">
                    12 SEATS MAX
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <SessionsBoundary>
        <Suspense fallback={<UpcomingSessionsSkeleton />}>
          <UpcomingSessions />
        </Suspense>
      </SessionsBoundary>
    </CraftFilter>
  );
}
