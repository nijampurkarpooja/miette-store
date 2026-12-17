import type { Metadata } from "next";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Miette",
  description:
    "A creative lifestyle store in Pune: objects, an Open Table and workshops.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="riso-dots bg-surface font-sans text-body-md text-on-surface antialiased">
        <a
          href="#main"
          className="sr-only border-2 border-primary bg-tertiary-container font-mono text-label-md text-primary uppercase [--focus-ring:var(--color-inverse-primary)] focus:not-sr-only focus:fixed focus:top-step-sm focus:left-step-sm focus:z-50 focus:px-step-md focus:py-step-sm"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
