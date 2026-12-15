import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { experiences } from "@/content/experiences";
import { hostById } from "@/content/hosts";
import { formatPrice } from "@/lib/money";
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
    <>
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
      <section
        aria-labelledby="programme-heading"
        className="border-primary border-b-2"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-step-xl px-step-md py-step-3xl lg:px-step-xl lg:py-step-4xl">
          <div>
            <p className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
              The programme
            </p>
            <h2
              id="programme-heading"
              className="font-display text-display-lg-mobile lg:text-display-lg"
            >
              Every{" "}
              <em className="font-normal text-secondary italic">Experience</em>
            </h2>
          </div>
          <ul className="grid list-[''] gap-step-xl sm:grid-cols-2 lg:grid-cols-3">
            {experiences.map((experience) => {
              const hero = experience.images.find(
                (image) => image.role === "hero",
              );
              if (!hero)
                throw new Error(`Missing hero for "${experience.slug}"`);
              return (
                <li
                  key={experience.id}
                  className="ink-shadow-primary flex flex-col gap-step-md border-2 border-primary bg-surface-container-low p-step-md"
                >
                  <Image
                    src={hero.path}
                    alt={hero.alt}
                    width={800}
                    height={600}
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 100vw"
                    className="aspect-[4/3] w-full border border-primary object-cover"
                  />
                  <h3 className="text-balance font-display text-headline-md">
                    {experience.title}
                  </h3>
                  <p className="text-pretty text-body-md text-on-surface-variant">
                    {experience.summary}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-step-md border-primary border-t border-dashed pt-step-sm">
                    <p className="font-mono text-label-sm">
                      Host: <strong>{hostById(experience.hostId).name}</strong>{" "}
                      · <strong>{formatPrice(experience.priceInPaise)}</strong>
                    </p>
                    <Link
                      href={`/experiences/${experience.slug}`}
                      className="relative font-bold font-mono text-label-md text-on-secondary-container uppercase hover:text-primary after:absolute after:-inset-2"
                    >
                      Explore details
                      <span className="sr-only"> of {experience.title}</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
