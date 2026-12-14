"use client";

import { useEffect, useState } from "react";
import { ChapterLink } from "@/components/chapter-link";

type SpineLinkProps = {
  number: string;
  label: string;
  href: string;
};

export function SpineLink({ number, label, href }: SpineLinkProps) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, []);

  const restore = () => setDismissed(false);

  return (
    <ChapterLink
      href={href}
      onFocus={restore}
      onMouseEnter={restore}
      className="group relative grid size-11 place-items-center font-mono text-label-md underline-offset-4 transition-colors duration-state-change ease-state-change hover:text-inverse-primary aria-[current]:text-inverse-primary aria-[current]:underline"
    >
      <span
        aria-hidden="true"
        className="transition-transform duration-state-change ease-state-change motion-safe:group-hover:-translate-y-0.5"
      >
        {number}
      </span>
      <span
        className={`pointer-events-none absolute top-1/2 left-full -translate-y-1/2 pl-1 opacity-0 transition-opacity duration-state-change ease-state-change ${dismissed ? "" : "group-hover:pointer-events-auto group-hover:opacity-100 group-focus-visible:opacity-100"}`}
      >
        <span className="ink-shadow-primary block whitespace-nowrap border-2 border-primary bg-tertiary-container px-2.5 py-1 text-label-sm text-primary uppercase">
          {number} · {label}
        </span>
      </span>
    </ChapterLink>
  );
}
