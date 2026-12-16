import type { Metadata } from "next";
import Link from "next/link";
import { LostScrap } from "@/components/proof-art";
import { ProofCard } from "@/components/proof-card";
import { SiteShell } from "@/components/site-shell";
import {
  actionStyle,
  StatusPage,
  secondActionStyle,
  thirdActionStyle,
} from "@/components/status-page";

export const metadata: Metadata = {
  title: "Page not found · Miette",
};

export default function NotFound() {
  return (
    <SiteShell>
      <StatusPage
        chip="404 · Page not found"
        chipStyle="bg-primary text-on-primary"
        folio="Unnumbered folio · Off the press"
        kicker="A tiny crumb went missing"
        title={
          <>
            Oh, <em className="text-secondary">crumbs!</em>
          </>
        }
        titleStyle="text-display-xl-mobile lg:text-display-xl"
        body="This page has wandered off, or the address slipped on the way here. The rest of the shop is where you left it."
        note="Double-check the address, or pick up a trail above."
        art={
          <ProofCard
            className="max-w-md"
            cardStyle="ink-shadow-surface-variant rotate-1 border-primary"
            stampStyle="border-primary bg-tertiary-container text-primary"
            stamp={
              <>
                <span>Lost</span>
                <span>scrap</span>
              </>
            }
            caption="Fig. 404 · Wandered off the sheet"
          >
            <LostScrap />
          </ProofCard>
        }
      >
        <Link href="/" className={actionStyle}>
          Back to homepage
          <span aria-hidden="true">→</span>
        </Link>
        <Link href="/shop" className={secondActionStyle}>
          Browse the shop
        </Link>
        <Link href="/experiences" className={thirdActionStyle}>
          Explore experiences
        </Link>
      </StatusPage>
    </SiteShell>
  );
}
