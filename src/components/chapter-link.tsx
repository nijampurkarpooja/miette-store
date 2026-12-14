"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentProps, Suspense } from "react";
import { currentState } from "@/lib/site";

type ChapterLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

export function ChapterLink(props: ChapterLinkProps) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <CurrentAwareLink {...props} />
    </Suspense>
  );
}

function CurrentAwareLink(props: ChapterLinkProps) {
  const pathname = usePathname();
  return <Link {...props} aria-current={currentState(pathname, props.href)} />;
}
