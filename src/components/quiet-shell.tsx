import type { ReactNode } from "react";
import { Wordmark } from "@/components/wordmark";

export function QuietShell({
  aside,
  children,
}: {
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-primary border-b-2 bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-step-md px-step-md py-step-sm lg:px-step-xl">
          <Wordmark labelStyle="" />
          {aside}
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 flex-col justify-center"
      >
        {children}
      </main>
    </div>
  );
}
