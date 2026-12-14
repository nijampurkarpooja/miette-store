import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { experiences } from "@/content/experiences";
import { formatPrice } from "@/lib/money";

export const ensureStatic = "navigation";
export const instant = false;

function experienceFor(slug: string) {
  const experience = experiences.find((candidate) => candidate.slug === slug);
  if (!experience) notFound();
  return experience;
}

export function generateStaticParams() {
  return experiences.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { title, summary } = experienceFor(slug);
  return { title: `${title} · Miette`, description: summary };
}

export default async function ExperiencePage({
  params,
}: PageProps<"/experiences/[slug]">) {
  const { slug } = await params;
  const experience = experienceFor(slug);
  const [hero, ...gallery] = experience.images;

  return (
    <article className="mx-auto grid max-w-7xl items-start gap-step-2xl px-step-md pt-step-xl pb-step-3xl lg:grid-cols-12 lg:px-step-xl lg:pt-step-2xl">
      <div className="lg:col-span-7">
        <h1 className="text-balance font-display text-display-lg-mobile lg:text-display-lg">
          {experience.title}
        </h1>
        <p className="mt-step-sm font-display text-headline-sm text-secondary italic">
          Hosted by {experience.host}
        </p>
        <p className="ink-shadow-surface-variant mt-step-lg inline-flex flex-wrap items-baseline gap-x-step-md border-2 border-primary bg-surface-container-lowest px-step-lg py-step-md">
          <span className="font-display text-headline-lg-mobile lg:text-headline-lg">
            {formatPrice(experience.priceInPaise)}
          </span>
          <span className="font-mono text-label-sm uppercase">
            per Seat, taxes included
          </span>
        </p>
        <p className="mt-step-xl max-w-prose text-body-lg">
          {experience.description}
        </p>
        {gallery.length > 0 && (
          <ul className="mt-step-xl grid gap-step-md sm:grid-cols-2">
            {gallery.map((image) => (
              <li key={image.path}>
                <Image
                  src={image.path}
                  alt={image.alt}
                  width={800}
                  height={600}
                  className="aspect-[4/3] h-auto w-full border border-primary object-cover"
                />
              </li>
            ))}
          </ul>
        )}
        <h2 className="mt-step-xl font-display text-headline-md">
          What's included
        </h2>
        <ul className="mt-step-md max-w-prose list-disc space-y-step-sm pl-step-lg marker:text-secondary">
          {experience.included.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-step-xl max-w-prose border-primary/30 border-t-2 border-dashed pt-step-md font-mono text-label-sm uppercase">
          Demo content: Miette is an invented store, so this Experience, its
          host and its price are made up.
        </p>
      </div>
      <div className="order-first border-2 border-primary bg-surface-container-lowest p-2.5 lg:order-none lg:col-span-5">
        <Image
          src={hero.path}
          alt={hero.alt}
          width={800}
          height={600}
          loading="eager"
          fetchPriority="high"
          className="aspect-[4/3] h-auto w-full border border-primary object-cover"
        />
      </div>
    </article>
  );
}
