import Link from "next/link";
import { MobileMenu } from "@/components/mobile-menu";
import { SpineLink } from "@/components/spine-link";
import { Wordmark } from "@/components/wordmark";
import { chapters, store } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="ground-cobalt sticky top-0 z-40 flex items-center gap-step-sm border-primary border-b-2 px-step-md py-step-sm lg:h-screen lg:border-b-0 lg:flex-col lg:justify-between lg:px-step-xs lg:py-step-lg">
      <Wordmark />
      <Link
        href="/experiences"
        className="ml-auto inline-flex min-h-10 items-center px-2 font-mono text-label-sm text-inverse-primary uppercase underline underline-offset-4 hover:text-on-primary lg:hidden"
      >
        Experiences
      </Link>
      <MobileMenu />
      <nav aria-label="Primary" className="hidden lg:block">
        <ul className="flex flex-col items-center gap-1.5">
          {chapters.map((chapter) => (
            <li key={chapter.href}>
              <SpineLink {...chapter} />
            </li>
          ))}
        </ul>
      </nav>
      <Link
        href="/visit-us"
        className="hidden rotate-180 px-step-xs py-step-sm font-mono text-label-sm text-inverse-primary [writing-mode:vertical-rl] hover:underline lg:block"
      >
        <span className="sr-only">Opening hours </span>
        {store.openingTimes}
      </Link>
    </header>
  );
}
