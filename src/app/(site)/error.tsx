"use client";

import Link from "next/link";
import { SlippedDrum } from "@/components/proof-art";
import { ProofCard } from "@/components/proof-card";
import {
  actionStyle,
  StatusPage,
  secondActionStyle,
} from "@/components/status-page";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <StatusPage
      chip="Press pause · Unexpected"
      chipStyle="bg-secondary text-on-secondary"
      folio="Miette · Studio notice"
      kicker="A small hiccup at the press"
      title={
        <>
          The ink <em className="text-secondary">smudged.</em>
        </>
      }
      titleStyle="text-display-lg-mobile lg:text-display-lg"
      body="This page didn't load properly. It's on our side, not yours. Give it another try, or head back to somewhere familiar."
      note={
        <>
          If it keeps stalling, head home or{" "}
          <Link
            href="/visit-us"
            className="underline underline-offset-4 hover:text-secondary"
          >
            visit us
          </Link>{" "}
          in person.
        </>
      }
      art={
        <ProofCard
          className="max-w-md"
          cardStyle="ink-shadow-secondary -rotate-1 border-primary"
          stampStyle="border-primary bg-surface-variant text-primary"
          stamp={
            <>
              <span>Press</span>
              <span>paused</span>
            </>
          }
          caption="Fig. 00 · Slipped ink drum"
        >
          <SlippedDrum />
        </ProofCard>
      }
    >
      <button type="button" onClick={() => retry()} className={actionStyle}>
        <span aria-hidden="true">↻</span>
        Try again
      </button>
      <Link href="/" className={secondActionStyle}>
        Back to homepage
        <span aria-hidden="true">→</span>
      </Link>
    </StatusPage>
  );
}
