import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { crafts } from "@/content/crafts";
import { type Experience, experiences } from "@/content/experiences";
import { hostById } from "@/content/hosts";
import { formatPrice } from "@/lib/money";
import { type SessionSummary, toSessionSummary } from "@/lib/session-schema";
import { formatSessionDate, formatSessionTimes } from "@/lib/session-time";
import {
  listUpcomingSessions,
  type UpcomingSession,
} from "@/server/booking/upcoming-sessions";
import { getDb } from "@/server/db";

const label = "font-mono text-label-sm uppercase";

function experienceOf(session: UpcomingSession): Experience {
  const experience = experiences.find(
    (candidate) => candidate.id === session.experienceId,
  );
  if (!experience) throw new Error(`No content for "${session.experienceId}"`);
  return experience;
}

function heroOf(experience: Experience) {
  const hero = experience.images.find((image) => image.role === "hero");
  if (!hero) throw new Error(`Missing hero for "${experience.slug}"`);
  return hero;
}

function seatsBadge(seatsLeft: number): string {
  if (seatsLeft === 0) return "Fully booked";
  return seatsLeft === 1 ? "1 Seat left" : `${seatsLeft} Seats left`;
}

function whenOf(summary: SessionSummary): string {
  return `${formatSessionDate(summary.startsAt)} · ${formatSessionTimes(summary.startsAt, summary.endsAt)}`;
}

function Spotlight({
  session,
  forCraft = false,
}: {
  session: UpcomingSession;
  forCraft?: boolean;
}) {
  const experience = experienceOf(session);
  const hero = heroOf(experience);
  const summary = toSessionSummary(session);
  return (
    <section
      data-category={experience.craft}
      data-spotlight={forCraft ? experience.craft : undefined}
      className="riso-poster-dots ground-cobalt border-primary border-b-2 py-step-3xl"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-step-xl px-step-md md:grid-cols-12 lg:px-step-xl">
        <div className="ink-shadow-secondary -rotate-1 border-2 border-on-primary bg-surface p-2.5 md:col-span-6 lg:col-span-7">
          <Image
            src={hero.path}
            alt={hero.alt}
            width={1280}
            height={720}
            sizes="(min-width: 1024px) 700px, 100vw"
            className="aspect-[16/9] w-full border border-primary object-cover"
          />
        </div>
        <div className="flex flex-col gap-step-md md:col-span-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-step-sm">
            <span
              className={`${label} border border-on-primary bg-tertiary-container px-3 py-1 font-bold text-primary`}
            >
              {seatsBadge(session.seatsLeft)}
            </span>
            <span className={`${label} text-inverse-primary`}>
              {forCraft
                ? `Next in ${crafts.find((craft) => craft.id === experience.craft)?.label}`
                : "Up next at the table"}
            </span>
          </div>
          <p className="font-mono text-inverse-primary text-label-md uppercase">
            <time dateTime={summary.startsAt}>{whenOf(summary)}</time>
          </p>
          <h2 className="text-balance font-display text-display-lg-mobile lg:text-display-lg">
            {experience.title}
          </h2>
          <p className="text-pretty text-body-md text-on-primary/90">
            {experience.summary}
          </p>
          <div className="grid grid-cols-2 gap-step-md border-on-primary/35 border-y border-dashed py-step-sm font-mono text-label-sm">
            <p>
              <span className="block text-inverse-primary">HOST</span>
              {hostById(experience.hostId).name}
            </p>
            <p>
              <span className="block text-inverse-primary">PRICE</span>
              {formatPrice(session.priceInPaise)} per Seat
            </p>
          </div>
          <div className="pt-step-xs">
            <Link
              href={`/experiences/${experience.slug}`}
              className="ink-shadow-primary inline-flex items-center gap-step-sm border-2 border-on-primary bg-secondary px-step-xl py-step-md font-mono text-label-md text-on-secondary uppercase hover:bg-tertiary-container hover:text-primary"
            >
              View workshop details <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function SessionCard({
  session,
  index,
  accent,
}: {
  session: UpcomingSession;
  index: number;
  accent: boolean;
}) {
  const experience = experienceOf(session);
  const hero = heroOf(experience);
  const summary = toSessionSummary(session);
  const image = (
    <Image
      src={hero.path}
      alt={hero.alt}
      width={960}
      height={540}
      sizes="(min-width: 1024px) 560px, 100vw"
      className={`w-full object-cover ${accent ? "aspect-[4/3] border border-primary" : "aspect-[16/9]"}`}
    />
  );
  return (
    <article
      data-category={experience.craft}
      className={`ink-shadow-primary flex flex-col gap-step-md border-2 border-primary p-step-lg ${
        accent
          ? "rotate-1 bg-tertiary-container text-primary md:col-span-6 lg:col-span-5"
          : "bg-surface-container-low md:col-span-6 lg:col-span-7"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-step-sm">
        {accent ? (
          <time dateTime={summary.startsAt} className={`${label} font-bold`}>
            {whenOf(summary)}
          </time>
        ) : (
          <p className="flex items-center gap-step-sm">
            <span className="font-display text-headline-lg text-primary leading-none">
              {String(index).padStart(2, "0")}
            </span>
            <time
              dateTime={summary.startsAt}
              className={`${label} font-bold text-on-secondary-container`}
            >
              {whenOf(summary)}
            </time>
          </p>
        )}
        <span
          className={`${label} ${
            accent
              ? "bg-primary px-2.5 py-0.5 text-on-primary"
              : "border border-primary bg-tertiary-container px-3 py-1 text-primary"
          }`}
        >
          {seatsBadge(session.seatsLeft)}
        </span>
      </div>
      {accent ? (
        <div className="border-2 border-primary bg-surface-container-lowest p-1.5">
          {image}
        </div>
      ) : (
        <div className="overflow-hidden border-2 border-primary bg-surface">
          {image}
        </div>
      )}
      <div className="flex flex-col gap-step-xs">
        <h3
          className={`font-display text-headline-md text-primary ${accent ? "italic" : ""}`}
        >
          {experience.title}
        </h3>
        <p
          className={`text-pretty text-body-md ${accent ? "text-primary" : "text-on-surface-variant"}`}
        >
          {experience.summary}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-step-md border-primary border-t border-dashed pt-step-sm">
        <p
          className={`font-mono text-label-sm ${accent ? "" : "text-primary"}`}
        >
          HOST: <strong>{hostById(experience.hostId).name}</strong> ·{" "}
          <strong>{formatPrice(session.priceInPaise)}</strong>
        </p>
        <Link
          href={`/experiences/${experience.slug}`}
          className={`inline-flex items-center gap-1.5 font-mono uppercase ${
            accent
              ? "bg-primary px-step-md py-2 text-label-sm text-on-primary hover:bg-secondary"
              : "text-label-md text-on-secondary-container hover:text-primary"
          }`}
        >
          Explore details
          <span className="sr-only"> of {experience.title}</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

function SmallCard({
  session,
  position,
}: {
  session: UpcomingSession;
  position: number;
}) {
  const experience = experienceOf(session);
  const hero = heroOf(experience);
  const summary = toSessionSummary(session);
  const first = position === 0;
  return (
    <article
      data-category={experience.craft}
      className={`flex flex-col justify-between gap-step-md border-2 border-primary p-step-md lg:col-span-4 ${
        first
          ? "ink-shadow-primary -rotate-1 bg-surface"
          : "bg-surface-container"
      }`}
    >
      <div className="flex flex-col gap-step-sm">
        <div className="flex items-center justify-between gap-step-sm">
          <time
            dateTime={summary.startsAt}
            className={`${label} ${first ? "font-bold text-primary" : "text-on-surface-variant"}`}
          >
            {whenOf(summary)}
          </time>
          <span
            className={`${label} px-2.5 py-0.5 ${first ? "bg-secondary text-on-secondary" : "bg-primary text-on-primary"}`}
          >
            {seatsBadge(session.seatsLeft)}
          </span>
        </div>
        <Image
          src={hero.path}
          alt={hero.alt}
          width={640}
          height={480}
          sizes="(min-width: 1024px) 400px, 100vw"
          className="aspect-[4/3] w-full border border-primary object-cover"
        />
        <h3 className="font-display text-headline-sm text-primary">
          {experience.title}
        </h3>
        <p className="text-pretty text-body-sm text-on-surface-variant">
          {experience.summary}
        </p>
      </div>
      <div className="flex items-center justify-between gap-step-sm border-primary border-t border-dashed pt-step-sm">
        <span
          className={`font-mono text-label-sm ${first ? "text-primary" : "text-on-surface-variant"}`}
        >
          {hostById(experience.hostId).name} ·{" "}
          {formatPrice(session.priceInPaise)}
        </span>
        <Link
          href={`/experiences/${experience.slug}`}
          className={`font-mono text-label-sm uppercase underline underline-offset-4 ${
            first
              ? "text-on-secondary-container hover:text-primary"
              : "text-primary hover:text-on-secondary-container"
          }`}
        >
          View details<span className="sr-only"> of {experience.title}</span>{" "}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

const OPEN_TABLE_CARD = {
  path: "/open-table/card.webp",
  alt: "A visitor sketching at the long Miette table with a cup of chai and a tin of pencils",
};

const OPEN_TABLE_SPOTLIGHT = {
  path: "/open-table/spotlight.webp",
  alt: "Visitors working on their own small projects along the long Miette table in the afternoon light",
};

function OpenTableSpotlight() {
  return (
    <section
      data-category="open"
      data-spotlight="open"
      className="riso-poster-dots ground-cobalt border-primary border-b-2 py-step-3xl"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-step-xl px-step-md md:grid-cols-12 lg:px-step-xl">
        <div className="ink-shadow-secondary rotate-1 border-2 border-on-primary bg-surface p-2.5 md:col-span-6 lg:col-span-7">
          <Image
            src={OPEN_TABLE_SPOTLIGHT.path}
            alt={OPEN_TABLE_SPOTLIGHT.alt}
            width={1280}
            height={720}
            sizes="(min-width: 1024px) 700px, 100vw"
            className="aspect-[16/9] w-full border border-primary object-cover"
          />
        </div>
        <div className="flex flex-col gap-step-md md:col-span-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-step-sm">
            <span
              className={`${label} border border-on-primary bg-tertiary-container px-3 py-1 font-bold text-primary`}
            >
              Drop-in · Free
            </span>
            <span className={`${label} text-inverse-primary`}>
              Always at the table
            </span>
          </div>
          <h2 className="text-balance font-display text-display-lg-mobile lg:text-display-lg">
            Open Table
          </h2>
          <p className="text-pretty text-body-md text-on-primary/90">
            Free, unbooked making at Miette&apos;s table, open whenever no
            workshop is running. Pull up a stool, bring a project and stay as
            long as you like.
          </p>
          <div className="grid grid-cols-2 gap-step-md border-on-primary/35 border-y border-dashed py-step-sm font-mono text-label-sm">
            <p>
              <span className="block text-inverse-primary">WHEN</span>
              Whenever no workshop is on
            </p>
            <p>
              <span className="block text-inverse-primary">COST</span>
              Free, no booking
            </p>
          </div>
          <div className="pt-step-xs">
            <Link
              href="/visit-us"
              className="ink-shadow-primary inline-flex items-center gap-step-sm border-2 border-on-primary bg-secondary px-step-xl py-step-md font-mono text-label-md text-on-secondary uppercase hover:bg-tertiary-container hover:text-primary"
            >
              Plan your visit <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function OpenTableCard() {
  return (
    <article
      data-category="open"
      className="ink-shadow-secondary flex rotate-1 flex-col justify-between gap-step-md border-2 border-primary bg-tertiary-container p-step-md text-primary md:col-span-2 lg:col-span-4"
    >
      <div className="flex flex-col gap-step-sm">
        <div className="flex items-center justify-between gap-step-sm">
          <span className={`${label} font-bold`}>Open all day</span>
          <span
            className={`${label} border border-primary bg-surface px-2.5 py-0.5 text-primary`}
          >
            Drop-in · Free
          </span>
        </div>
        <Image
          src={OPEN_TABLE_CARD.path}
          alt={OPEN_TABLE_CARD.alt}
          width={640}
          height={480}
          sizes="(min-width: 1024px) 400px, 100vw"
          className="aspect-[4/3] w-full border border-primary object-cover"
        />
        <h3 className="font-display text-headline-sm text-primary italic">
          Open Table
        </h3>
        <p className="text-pretty text-body-sm text-primary">
          Free, unbooked making at Miette&apos;s table, open whenever no
          workshop is running. Pull up a stool and bring a project.
        </p>
      </div>
      <div className="flex items-center justify-between gap-step-sm border-primary border-t border-dashed pt-step-sm">
        <span className="font-mono text-label-sm">The Miette Table · Free</span>
        <Link
          href="/visit-us"
          className="font-mono text-label-sm text-primary uppercase underline underline-offset-4 hover:text-on-secondary-container"
        >
          Visit us <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export async function UpcomingSessions() {
  await connection();
  const upcoming = await listUpcomingSessions(getDb(), new Date());
  const [featured, ...rest] = upcoming;
  if (!featured) {
    return (
      <section className="ground-cobalt border-primary border-b-2 py-step-3xl">
        <p className="mx-auto max-w-7xl px-step-md font-mono text-label-md lg:px-step-xl">
          The table is being reset. New dates land here soon, so check back
          shortly.
        </p>
      </section>
    );
  }
  const calendar = rest.slice(0, 2);
  const more = rest.slice(2, 4);
  const craftSpotlights = new Map<string, UpcomingSession>();
  for (const session of rest) {
    const craft = experienceOf(session).craft;
    if (craft !== experienceOf(featured).craft && !craftSpotlights.has(craft)) {
      craftSpotlights.set(craft, session);
    }
  }
  return (
    <>
      <Spotlight session={featured} />
      {[...craftSpotlights.values()].map((session) => (
        <Spotlight key={session.id} session={session} forCraft />
      ))}
      <OpenTableSpotlight />
      {calendar.length > 0 && (
        <section
          data-section
          aria-labelledby="calendar-heading"
          className="border-primary border-b-2 bg-surface py-step-3xl lg:py-step-4xl"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-step-2xl px-step-md lg:px-step-xl">
            <div className="flex flex-wrap items-end justify-between gap-step-md">
              <div>
                <p
                  className={`${label} block font-bold text-on-secondary-container`}
                >
                  Upcoming Sessions
                </p>
                <h2
                  id="calendar-heading"
                  className="font-display text-display-lg-mobile text-primary lg:text-display-lg"
                >
                  On the{" "}
                  <em className="font-normal text-secondary italic">
                    calendar.
                  </em>
                </h2>
              </div>
              <span className={`${label} text-on-surface-variant`}>
                Materials &amp; a pot of warm chai, on the house
              </span>
            </div>
            <div className="grid grid-cols-1 items-start gap-step-xl md:grid-cols-12">
              {calendar.map((session, position) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  index={position + 1}
                  accent={position % 2 === 1}
                />
              ))}
            </div>
          </div>
        </section>
      )}
      <section
        data-section
        aria-labelledby="more-heading"
        className="border-primary border-b-2 bg-surface-variant py-step-3xl lg:py-step-4xl"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-step-2xl px-step-md lg:px-step-xl">
          <div>
            <p className={`${label} block font-bold text-primary`}>
              More ways to join
            </p>
            <h2
              id="more-heading"
              className="font-display text-display-lg-mobile text-primary lg:text-display-lg"
            >
              Waitlists, more dates &amp;{" "}
              <em className="font-normal text-on-secondary-container italic">
                Open Table.
              </em>
            </h2>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-step-xl md:grid-cols-2 lg:grid-cols-12">
            {more.map((session, position) => (
              <SmallCard
                key={session.id}
                session={session}
                position={position}
              />
            ))}
            <OpenTableCard />
          </div>
        </div>
      </section>
      <p
        data-empty
        className="ground-cobalt hidden border-primary border-b-2 px-step-md py-step-3xl font-mono text-label-md lg:px-step-xl"
      >
        Nothing in that craft on the table this week. The Rotation moves on, so
        check back soon.
      </p>
    </>
  );
}

export function UpcomingSessionsSkeleton() {
  return (
    <section className="ground-cobalt border-primary border-b-2 py-step-3xl">
      <div
        role="status"
        className="mx-auto grid max-w-7xl gap-step-md px-step-md md:grid-cols-2 lg:px-step-xl"
      >
        <span className="sr-only">Loading upcoming Sessions</span>
        {[0, 1].map((index) => (
          <div
            key={index}
            aria-hidden="true"
            className="h-64 animate-pulse border-2 border-on-primary bg-surface/20"
          />
        ))}
      </div>
    </section>
  );
}
