import Link from "next/link";
import type { ReactNode } from "react";
import { store } from "@/lib/site";
import { actionStyle, secondActionStyle } from "./status-page";

const sectionStyle = "border-primary border-b-2 py-step-3xl";
const innerStyle = "mx-auto max-w-7xl px-step-md lg:px-step-xl";
const monoLabel = "font-mono text-label-sm uppercase";

export function StampCard({
  label,
  tag,
  tilt,
  children,
}: {
  label: string;
  tag: string;
  tilt: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`ink-shadow-primary flex flex-col gap-step-md border-2 border-primary bg-tertiary-container p-step-lg lg:col-span-5 ${tilt}`}
    >
      <div className="flex items-center justify-between gap-step-sm border-primary border-b-2 border-dashed pb-step-sm">
        <h2 className="font-bold font-mono text-label-md uppercase">{label}</h2>
        <span className={`${monoLabel} font-bold text-on-secondary-container`}>
          {tag}
        </span>
      </div>
      {children}
    </section>
  );
}

export function PolicyCard({
  label,
  tag,
  title,
  footer,
  children,
}: {
  label: string;
  tag: string;
  title: string;
  footer: string;
  children: ReactNode;
}) {
  return (
    <article className="ink-shadow-primary flex flex-col justify-between gap-step-md border-2 border-primary bg-surface-container-lowest p-step-lg">
      <div className="flex flex-col gap-step-sm">
        <div className="flex items-center justify-between gap-step-sm border-outline-variant border-b border-dashed pb-step-sm">
          <span className="font-bold font-mono text-label-md uppercase">
            {label}
          </span>
          <span
            className={`${monoLabel} font-bold text-on-secondary-container`}
          >
            {tag}
          </span>
        </div>
        <h3 className="text-title-lg">{title}</h3>
        <div className="flex flex-col gap-step-sm text-pretty text-body-md text-on-surface-variant">
          {children}
        </div>
      </div>
      <p
        className={`${monoLabel} border-outline-variant border-t border-dashed pt-step-sm`}
      >
        {footer}
      </p>
    </article>
  );
}

export function PolicyBand({
  heading,
  intro,
  columns,
  children,
}: {
  heading: string;
  intro: string;
  columns: string;
  children: ReactNode;
}) {
  return (
    <section className={`${sectionStyle} bg-surface-variant`}>
      <div className={`${innerStyle} flex flex-col gap-step-xl`}>
        <div className="flex max-w-prose flex-col gap-step-sm">
          <h2 className="text-balance font-display text-headline-lg-mobile lg:text-headline-lg">
            {heading}
          </h2>
          <p className="text-pretty text-body-md text-on-surface-variant">
            {intro}
          </p>
        </div>
        <div className={`grid items-stretch gap-step-lg ${columns}`}>
          {children}
        </div>
      </div>
    </section>
  );
}

export function PolicyTable({
  heading,
  intro,
  head,
  rows,
}: {
  heading: string;
  intro: string;
  head: [string, string, string];
  rows: [string, string, string][];
}) {
  return (
    <section className={`${sectionStyle} bg-surface`}>
      <div className={`${innerStyle} flex flex-col gap-step-lg`}>
        <div className="flex max-w-prose flex-col gap-step-sm">
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">
            {heading}
          </h2>
          <p className="text-pretty text-body-md text-on-surface-variant">
            {intro}
          </p>
        </div>
        <table className="ink-shadow-primary w-full border-2 border-primary bg-surface-container-lowest text-left">
          <thead className="bg-primary text-on-primary">
            <tr className={`${monoLabel} align-baseline`}>
              {head.map((cell) => (
                <th
                  key={cell}
                  scope="col"
                  className="px-step-md py-step-sm font-normal"
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-dashed divide-outline-variant">
            {rows.map(([record, retention, next]) => (
              <tr key={record} className="align-baseline text-body-sm">
                <th scope="row" className="px-step-md py-step-md text-title-sm">
                  {record}
                </th>
                <td className="px-step-md py-step-md font-bold font-mono text-label-sm text-on-secondary-container uppercase">
                  {retention}
                </td>
                <td className="px-step-md py-step-md text-on-surface-variant">
                  {next}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PolicyList({
  heading,
  items,
}: {
  heading: string;
  items: { label: string; title: string; text: string }[];
}) {
  return (
    <section className={`${sectionStyle} bg-surface`}>
      <div className={`${innerStyle} flex flex-col gap-step-lg`}>
        <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg">
          {heading}
        </h2>
        <ol className="divide-y divide-dashed divide-primary border-primary border-t-2">
          {items.map((item) => (
            <li
              key={item.label}
              className="flex flex-col gap-step-sm py-step-md sm:flex-row sm:items-baseline"
            >
              <span
                className={`${monoLabel} w-44 shrink-0 font-bold text-on-secondary-container`}
              >
                {item.label}
              </span>
              <div>
                <h3 className="text-title-md">{item.title}</h3>
                <p className="mt-1 max-w-prose text-pretty text-body-sm text-on-surface-variant">
                  {item.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function PolicyPage({
  chip,
  folio,
  title,
  intro,
  aside,
  ask,
  related,
  children,
}: {
  chip: string;
  folio: string;
  title: ReactNode;
  intro: string;
  aside: ReactNode;
  ask: { heading: string; text: string };
  related: { href: string; label: string; heading: string; text: string };
  children: ReactNode;
}) {
  return (
    <>
      <section className={`${sectionStyle} bg-surface`}>
        <div className={`${innerStyle} flex flex-col gap-step-xl`}>
          <div className="flex flex-wrap items-center justify-between gap-step-md">
            <p className={`${monoLabel} flex items-center gap-step-sm`}>
              <Link
                href="/"
                className="inline-flex min-h-10 items-center underline-offset-4 hover:text-secondary hover:underline"
              >
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <span className="-rotate-1 bg-primary px-3 py-1 text-on-primary">
                {chip}
              </span>
            </p>
            <p className={`${monoLabel} text-on-surface-variant`}>{folio}</p>
          </div>
          <div className="grid items-start gap-step-xl lg:grid-cols-12">
            <div className="flex flex-col gap-step-md lg:col-span-7">
              <h1 className="text-balance font-display text-display-lg-mobile lg:text-display-lg">
                {title}
              </h1>
              <p className="max-w-prose text-pretty text-body-lg text-on-surface-variant">
                {intro}
              </p>
            </div>
            {aside}
          </div>
        </div>
      </section>
      {children}
      <section className={`${sectionStyle} border-b-0 bg-surface`}>
        <div
          className={`${innerStyle} grid items-start gap-step-xl lg:grid-cols-12`}
        >
          <div className="flex flex-col gap-step-md border-2 border-primary bg-surface-container-low p-step-lg lg:col-span-7">
            <h2 className="font-display text-headline-md">{ask.heading}</h2>
            <p className="text-pretty text-body-md text-on-surface-variant">
              {ask.text} Write to us at{" "}
              <a
                href={`mailto:${store.email}`}
                className="break-all font-bold underline underline-offset-4 hover:text-secondary"
              >
                {store.email}
              </a>
              .
            </p>
            <div className="flex flex-col gap-step-xs border-primary border-t-2 border-dashed pt-step-md">
              <h2 className="font-bold font-mono text-label-sm text-on-secondary-container uppercase">
                Demo content
              </h2>
              <p className="text-pretty text-body-sm text-on-surface-variant">
                Miette is an invented store, and this page is demo content.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-step-md border-2 border-primary bg-surface-container-lowest p-step-lg lg:col-span-5">
            <h2 className="text-title-lg">{related.heading}</h2>
            <p className="text-pretty text-body-sm text-on-surface-variant">
              {related.text}
            </p>
            <div className="flex flex-col gap-step-md sm:flex-row sm:flex-wrap">
              <Link href={related.href} className={actionStyle}>
                {related.label}
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/experiences" className={secondActionStyle}>
                Browse Experiences
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
