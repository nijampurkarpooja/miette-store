"use client";

import type { ComponentProps } from "react";
import ErrorPage from "@/app/(site)/error";
import { QuietShell } from "@/components/quiet-shell";

export default function HoldError(props: ComponentProps<typeof ErrorPage>) {
  return (
    <QuietShell>
      <ErrorPage {...props} />
    </QuietShell>
  );
}
