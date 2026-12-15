import Link from "next/link";
import { Crosshair } from "@/components/crosshair";
import { FooterMarks } from "@/components/footer-marks";
import { FooterWordmark } from "@/components/footer-wordmark";
import { ChaiAndStems } from "@/components/proof-art";
import { ProofCard } from "@/components/proof-card";
import { chapters, store } from "@/lib/site";

const sectionLabel = "font-mono text-label-sm text-inverse-primary uppercase";

const linkStyle =
  "underline-offset-4 transition-[color,translate] duration-state-change hover:text-inverse-primary hover:underline motion-safe:hover:translate-x-1";

const policies = [
  { label: "Privacy", href: "/privacy" },
  { label: "Refunds and cancellation", href: "/refunds" },
];

function StudioStrip() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-step-sm border-on-primary/35 border-b-2 border-dashed pb-step-md font-mono text-label-sm uppercase">
      <p className="inline-flex items-center gap-step-sm text-inverse-primary">
        <span className="size-2.5 rounded-full bg-secondary" />
        Riso press edition · Pune
      </p>
      <p className="text-on-primary/90">
        Ink on cream paper · 3-colour overprint
      </p>
      <p className="text-inverse-primary">
        {store.openDays} · {store.area}
      </p>
    </div>
  );
}

function Masthead() {
  return (
    <div className="grid items-center gap-step-xl border-on-primary/25 border-b-2 py-step-md lg:grid-cols-12 lg:gap-step-lg">
      <div className="flex flex-col gap-step-md lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-step-sm text-inverse-primary">
          <p className="font-mono text-label-sm uppercase">{store.street}</p>
          <p className="font-display text-body-md italic">
            A creative lifestyle store
          </p>
        </div>
        <FooterWordmark />
        <FooterMarks className="justify-end pt-step-xs" />
      </div>
      <div className="flex justify-center lg:col-span-4 lg:justify-end">
        <ProofCard
          className="max-w-xs"
          cardStyle="rotate-2 border-on-primary"
          stampStyle="border-on-primary bg-secondary text-on-secondary"
          stamp={
            <>
              <span>Come</span>
              <span>wander</span>
              <Crosshair ring="stroke-current" lines="stroke-current" />
            </>
          }
          caption="Fig. 09 · Chai & stems"
        >
          <ChaiAndStems />
        </ProofCard>
      </div>
    </div>
  );
}

function FooterInfo() {
  return (
    <div className="grid gap-step-xl pt-step-xs sm:grid-cols-2 lg:grid-cols-12">
      <nav aria-label="Footer" className="lg:col-span-5">
        <p className={sectionLabel}>Explore</p>
        <ul className="mt-step-sm">
          {chapters.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                className={`inline-flex min-h-10 items-center ${linkStyle}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Policies" className="lg:col-span-3">
        <p className={sectionLabel}>Policies</p>
        <ul className="mt-step-sm">
          {policies.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                className={`inline-flex min-h-10 items-center ${linkStyle}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col items-start gap-step-sm lg:col-span-4 lg:col-start-9">
        <p className={sectionLabel}>Contact</p>
        <address className="text-on-primary/90 not-italic">
          {store.address}
        </address>
        <p className="text-on-primary/90">{store.hours}</p>
        <a
          href={`mailto:${store.email}`}
          className={`inline-flex min-h-10 items-center break-all underline ${linkStyle}`}
        >
          {store.email}
        </a>
      </div>
    </div>
  );
}

function Colophon() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-step-sm border-on-primary/35 border-t border-dashed pt-step-md font-mono text-label-sm text-on-primary/85 uppercase">
      <p>© 2026 Miette · Founded by {store.founder}</p>
      <p className="inline-flex items-center gap-1.5">
        <Crosshair />
        {store.tagline}
      </p>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="ground-cobalt riso-poster-dots overflow-hidden border-inverse-primary border-t-4 py-step-2xl lg:py-step-3xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-step-xl px-step-md lg:px-step-xl">
        <StudioStrip />
        <Masthead />
        <FooterInfo />
        <Colophon />
      </div>
    </footer>
  );
}
