import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { ExperienceSessions } from "@/components/experience-sessions";
import { experiences } from "@/content/experiences";
import { hostById } from "@/content/hosts";
import { formatPrice } from "@/lib/money";
import { store } from "@/lib/site";
import { listScheduledExperienceIds } from "@/server/booking/upcoming-sessions";
import { getDb } from "@/server/db";

export const instant = false;

const LOCATION = `Miette, ${store.locality}`;

const SETTLE = "transition-transform duration-surface-enter ease-surface-enter";

const IMAGE_SIZES = {
  "4:3": { width: 800, height: 600 },
  "3:4": { width: 600, height: 800 },
  "16:9": { width: 800, height: 450 },
  "1:1": { width: 400, height: 400 },
};

function accented(heading: string, accent: string, colour: string) {
  const [before, after] = heading.split(accent);
  return (
    <>
      {before}
      <em
        className={`font-normal italic transition-[text-shadow] duration-surface-enter ease-surface-enter group-hover/heading:[text-shadow:0.05em_0.04em_0_var(--color-inverse-primary)] ${colour}`}
      >
        {accent}
      </em>
      {after}
    </>
  );
}

const experienceFor = cache(async (slug: string) => {
  await connection();
  const experience = experiences.find((candidate) => candidate.slug === slug);
  if (!experience) notFound();
  const { inRotation } = await listScheduledExperienceIds(getDb(), new Date());
  if (!inRotation.includes(experience.id)) notFound();
  return experience;
});

export async function generateMetadata({
  params,
}: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { title, summary } = await experienceFor(slug);
  return { title: `${title} · Miette`, description: summary };
}

export default async function ExperiencePage({
  params,
}: PageProps<"/experiences/[slug]">) {
  const { slug } = await params;
  const experience = await experienceFor(slug);
  const hero = experience.images.find((image) => image.role === "hero");
  const print = experience.images.find((image) => image.role === "print");
  const storyImages = experience.images.filter(
    (image) => image.role === "story",
  );
  if (!hero || !print) throw new Error(`Missing images for "${slug}"`);
  const host = hostById(experience.hostId);

  return (
    <article>
      <section className="border-primary border-b-2">
        <div className="mx-auto grid max-w-7xl items-start gap-step-xl px-step-md py-step-xl md:grid-cols-12 lg:px-step-xl lg:py-step-2xl">
          <div className="flex flex-col items-start gap-step-lg md:col-span-7">
            <h1 className="group/heading text-balance font-display text-display-xl-mobile lg:text-display-xl">
              {accented(
                experience.title,
                experience.titleAccent,
                "text-secondary",
              )}
            </h1>
            <p className="max-w-prose text-body-lg text-on-surface-variant">
              {experience.summary}
            </p>
            <dl className="grid w-full grid-cols-2 gap-step-md sm:grid-cols-3 border-primary border-y-2 border-dashed py-step-md font-mono text-label-sm">
              <div>
                <dt className="text-on-surface-variant uppercase">Host</dt>
                <dd className="font-bold">{host.name}</dd>
              </div>
              <div>
                <dt className="text-on-surface-variant uppercase">Location</dt>
                <dd className="font-bold">{LOCATION}</dd>
              </div>
              <div>
                <dt className="text-on-surface-variant uppercase">Price</dt>
                <dd className="font-bold">
                  {formatPrice(experience.priceInPaise)} per Seat, taxes
                  included
                </dd>
              </div>
            </dl>
          </div>
          <div className="relative md:col-span-5">
            <div className="ink-shadow-surface-variant border-2 transition-shadow duration-surface-enter ease-surface-enter motion-safe:hover:[box-shadow:10px_3px_0_var(--color-surface-variant)] border-primary bg-surface-container-lowest p-2.5">
              <Image
                src={hero.path}
                alt={hero.alt}
                {...IMAGE_SIZES[hero.shape]}
                sizes="(min-width: 1280px) 500px, (min-width: 768px) 40vw, 100vw"
                loading="eager"
                fetchPriority="high"
                className="h-auto w-full border border-primary"
              />
            </div>
            <figure
              className={`ink-shadow-primary -rotate-2 motion-safe:hover:rotate-0 ${SETTLE} mt-step-md border-2 border-primary bg-tertiary-container p-2 lg:absolute lg:-bottom-8 lg:-left-6 lg:mt-0 lg:w-52`}
            >
              <Image
                src={print.path}
                alt={print.alt}
                {...IMAGE_SIZES[print.shape]}
                sizes="(min-width: 1024px) 208px, (min-width: 768px) 40vw, 100vw"
                className="h-auto w-full border border-primary"
              />
              <figcaption className="pt-step-sm font-mono text-label-sm text-primary uppercase">
                {print.caption}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section className="border-primary border-b-2 bg-surface-variant">
        <div className="mx-auto grid max-w-7xl items-start gap-step-xl px-step-md py-step-3xl md:grid-cols-12 lg:px-step-xl lg:py-step-4xl">
          <div className="flex flex-col gap-step-lg md:col-span-7">
            <p className="self-start bg-primary px-3 py-1 font-mono text-label-sm text-on-primary uppercase">
              The story
            </p>
            <h2 className="group/heading w-fit text-balance font-display text-display-lg-mobile lg:text-display-lg">
              {accented(
                experience.storyHeading,
                experience.storyAccent,
                "text-on-secondary-container",
              )}
            </h2>
            <div className="flex flex-col gap-step-md">
              <p className="max-w-prose text-pretty text-body-lg">
                {experience.description}
              </p>
              <p className="max-w-prose text-pretty text-body-md text-on-surface-variant">
                {experience.storyNote}
              </p>
            </div>
            <ol className="divide-y divide-dashed divide-primary border-primary border-t-2">
              {experience.steps.map((step, index) => (
                <li
                  key={step.title}
                  className="flex flex-col gap-step-sm py-step-md sm:flex-row sm:items-baseline"
                >
                  <span className="shrink-0 font-bold font-mono text-label-sm text-on-secondary-container uppercase sm:w-32">
                    {String(index + 1).padStart(2, "0")} · {step.label}
                  </span>
                  <div>
                    <h3 className="text-title-md">{step.title}</h3>
                    <p className="mt-0.5 text-pretty text-body-sm">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-step-lg md:col-span-5">
            {storyImages.map((image, index) => (
              <figure
                key={image.path}
                className={
                  index % 2 === 0
                    ? `ink-shadow-primary rotate-1 motion-safe:hover:rotate-2 ${SETTLE} border-2 border-primary bg-surface p-step-sm`
                    : `ink-shadow-secondary -rotate-1 motion-safe:hover:-rotate-2 ${SETTLE} border-2 border-primary bg-tertiary-container p-step-sm`
                }
              >
                <Image
                  src={image.path}
                  alt={image.alt}
                  {...IMAGE_SIZES[image.shape]}
                  sizes="(min-width: 1280px) 500px, (min-width: 768px) 40vw, 100vw"
                  className="h-auto w-full border border-primary"
                />
                <figcaption className="pt-step-sm font-mono text-label-sm text-primary uppercase">
                  {image.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section className="border-primary border-b-2">
        <div className="mx-auto grid max-w-7xl items-start gap-step-xl px-step-md py-step-3xl md:grid-cols-12 lg:px-step-xl lg:py-step-4xl">
          <div className="flex flex-col gap-step-lg md:col-span-6">
            <div>
              <p className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
                Good to know
              </p>
              <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">
                What's included
              </h2>
            </div>
            <ul className="flex list-[''] flex-col gap-step-md border-2 border-primary bg-surface-container-low p-step-lg">
              {experience.included.map((item) => (
                <li
                  key={item}
                  className="group/item flex items-baseline gap-step-md border-primary border-b border-dashed pb-step-sm last:border-b-0 last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block font-bold font-mono text-label-sm text-secondary motion-safe:group-hover/item:rotate-90 ${SETTLE}`}
                  >
                    {"✳\uFE0E"}
                  </span>
                  <span className="flex-1 text-body-md">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-step-lg md:col-span-6">
            <section
              aria-labelledby="host-heading"
              className="group/host ink-shadow-primary flex flex-col items-center gap-step-md border-2 border-primary bg-tertiary-container p-step-lg text-primary sm:flex-row md:flex-col md:items-start lg:flex-row lg:items-center"
            >
              <Image
                src={host.portrait.path}
                alt={host.portrait.alt}
                {...IMAGE_SIZES[host.portrait.shape]}
                sizes="(min-width: 640px) 160px, 100vw"
                className={`aspect-square w-full shrink-0 border-2 border-primary object-cover motion-safe:group-hover/host:-rotate-2 sm:w-40 ${SETTLE}`}
              />
              <div className="flex flex-col gap-step-xs">
                <h2
                  id="host-heading"
                  className="font-bold font-mono text-label-sm uppercase"
                >
                  Your host
                </h2>
                <p className="font-display text-headline-sm italic">
                  {host.name}
                </p>
                <p className="text-pretty text-body-sm">{host.bio}</p>
              </div>
            </section>
            <aside className="flex flex-col gap-step-xs border-2 border-primary bg-surface p-step-lg">
              <h2 className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
                Demo content
              </h2>
              <p className="text-pretty text-body-sm text-on-surface-variant">
                Miette is an invented store, so this Experience, its host and
                its price are made up.
              </p>
            </aside>
          </div>
        </div>
      </section>
      <section
        id="sessions"
        aria-labelledby="sessions-heading"
        className="riso-poster-dots ground-cobalt"
      >
        <div className="mx-auto grid max-w-7xl items-start gap-step-xl px-step-md py-step-3xl md:grid-cols-12 lg:px-step-xl lg:py-step-4xl">
          <div className="flex flex-col gap-step-md md:col-span-5">
            <p className="font-mono text-inverse-primary text-label-md uppercase">
              Join the table
            </p>
            <h2
              id="sessions-heading"
              className="text-balance font-display text-display-lg-mobile text-on-primary lg:text-display-lg"
            >
              Upcoming{" "}
              <em className="font-normal text-inverse-primary italic">
                Sessions
              </em>
            </h2>
            <p className="text-pretty text-body-md text-on-primary/90">
              Each Session is one dated run of {experience.title}. Seats are
              counted when you open this page.
            </p>
          </div>
          <div className="md:col-span-7">
            <ExperienceSessions slug={slug} title={experience.title} />
          </div>
        </div>
      </section>
    </article>
  );
}
