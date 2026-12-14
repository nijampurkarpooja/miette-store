"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChapterLink } from "@/components/chapter-link";
import { Wordmark } from "@/components/wordmark";
import { chapters, store } from "@/lib/site";

const DESKTOP_QUERY = "(min-width: 64rem)";

export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = () => {
      if (!desktop.matches || !dialogRef.current?.open) return;
      dialogRef.current.close();
      document.getElementById("main")?.focus();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function open() {
    dialogRef.current?.showModal();
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="site-menu"
        onClick={open}
        className="min-h-10 min-w-10 border-2 border-inverse-primary px-3 font-mono text-label-sm uppercase transition-colors duration-state-change hover:bg-tertiary-container hover:text-primary"
      >
        Menu
      </button>
      <dialog
        ref={dialogRef}
        id="site-menu"
        aria-label="Menu"
        onClose={handleClose}
        className="ground-cobalt riso-poster-dots fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col justify-between overflow-y-auto border-0 p-step-md -translate-y-3 opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-surface-enter ease-surface-enter open:flex open:translate-y-0 open:opacity-100 sm:p-step-xl starting:open:-translate-y-3 starting:open:opacity-0"
      >
        <div className="flex items-center justify-between border-on-primary/30 border-b-2 border-dashed pb-step-md">
          <Wordmark onClick={close} />
          <button
            type="button"
            onClick={close}
            className="min-h-10 border-2 border-tertiary-container bg-tertiary-container px-3 font-bold font-mono text-label-sm text-primary uppercase transition-colors duration-state-change hover:bg-surface"
          >
            Close <span aria-hidden="true">×</span>
          </button>
        </div>
        <ChapterList onNavigate={close} />
        <MenuFooter onNavigate={close} />
      </dialog>
    </div>
  );
}

function ChapterList({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav aria-label="Primary" className="my-auto py-step-lg">
      <p className="pb-step-sm font-mono text-inverse-primary text-label-sm uppercase tracking-wider">
        Five ways in · 01–05
      </p>
      <ul className="border-on-primary/25 border-t-2 border-dashed">
        {chapters.map(({ number, label, href }) => (
          <li
            key={href}
            className="border-on-primary/25 border-b-2 border-dashed"
          >
            <ChapterLink
              href={href}
              onClick={onNavigate}
              className="group/row flex items-center justify-between gap-step-md py-step-md transition-[padding] duration-state-change motion-safe:hover:pl-2"
            >
              <span className="flex items-baseline gap-step-md">
                <span className="font-mono text-inverse-primary text-label-sm">
                  {number}
                </span>
                <span className="font-display text-headline-md underline-offset-8 group-hover/row:text-inverse-primary group-aria-[current]/row:text-inverse-primary group-aria-[current]/row:underline sm:text-headline-lg">
                  {label}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="font-mono text-inverse-primary text-label-lg transition-transform duration-state-change motion-safe:group-hover/row:translate-x-1"
              >
                →
              </span>
            </ChapterLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function MenuFooter({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="flex flex-col gap-step-md border-on-primary/30 border-t-2 border-dashed pt-step-md">
      <Link
        href="/experiences"
        onClick={onNavigate}
        className="ink-shadow-inverse-primary flex items-center justify-between border-2 border-on-primary bg-secondary px-step-lg py-step-md font-mono text-label-md text-on-secondary uppercase transition-colors duration-state-change hover:bg-tertiary-container hover:text-primary"
      >
        Book a seat
        <span aria-hidden="true">→</span>
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-step-xs font-mono text-label-sm text-on-primary/80 uppercase">
        <p>{store.street} · Pune</p>
        <p>
          {store.openDays} {store.openingTimes}
        </p>
      </div>
    </div>
  );
}
