import Link from "next/link";
import type { ReactNode } from "react";

const action =
  "relative inline-flex min-h-12 items-center justify-center gap-step-sm border-2 border-primary px-step-lg py-step-md font-mono font-bold text-label-md uppercase transition-[color,background-color,translate] duration-state-change motion-safe:hover:not-active:-translate-y-0.5 after:absolute after:-inset-1.5";

export const actionStyle = `ink-shadow-primary bg-secondary text-on-secondary hover:bg-tertiary-container hover:text-primary ${action}`;

export const secondActionStyle = `ink-shadow-inverse-primary bg-surface-container-lowest text-primary hover:bg-surface-variant ${action}`;

export const thirdActionStyle = `bg-surface-variant text-primary hover:bg-tertiary-container ${action}`;

export function StatusPage({
  chip,
  chipStyle,
  folio,
  kicker,
  title,
  titleStyle,
  body,
  note,
  art,
  children,
}: {
  chip: string;
  chipStyle: string;
  folio: string;
  kicker: string;
  title: ReactNode;
  titleStyle: string;
  body: string;
  note: ReactNode;
  art: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-step-md pt-step-xl pb-step-3xl lg:px-step-xl lg:pt-step-2xl">
      <div className="flex flex-wrap items-center justify-between gap-step-sm font-mono text-label-sm uppercase">
        <p className="flex items-center gap-step-sm">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center underline-offset-4 hover:text-secondary hover:underline"
          >
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className={`-rotate-1 px-3 py-1 ${chipStyle}`}>{chip}</span>
        </p>
        <p className="font-bold text-secondary">{folio}</p>
      </div>
      <div className="mt-step-lg grid items-center gap-step-2xl lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="font-bold font-display text-headline-sm text-secondary italic">
            {kicker}
          </p>
          <h1 className={`mt-step-md text-balance font-display ${titleStyle}`}>
            {title}
          </h1>
          <p className="mt-step-md max-w-prose text-body-lg">{body}</p>
          <div className="mt-step-xl flex flex-col items-stretch gap-step-md sm:flex-row sm:flex-wrap sm:items-center">
            {children}
          </div>
          <p className="mt-step-xl border-primary/30 border-t-2 border-dashed pt-step-md font-mono text-label-sm uppercase">
            {note}
          </p>
        </div>
        <div className="order-first flex justify-center lg:order-none lg:col-span-5 lg:justify-end">
          {art}
        </div>
      </div>
    </div>
  );
}
