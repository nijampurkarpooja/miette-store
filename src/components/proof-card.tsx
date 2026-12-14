import type { ReactNode } from "react";
import { Crosshair } from "@/components/crosshair";

const tilt =
  "transition-transform duration-surface-enter ease-surface-enter motion-safe:group-hover/proof:rotate-0";

export function ProofCard({
  stamp,
  stampStyle,
  caption,
  className,
  cardStyle,
  children,
}: {
  stamp: ReactNode;
  stampStyle: string;
  caption: string;
  className: string;
  cardStyle: string;
  children: ReactNode;
}) {
  return (
    <div className={`group/proof relative w-full ${className}`}>
      <p
        aria-hidden="true"
        className={`absolute -top-4 -left-3 z-10 flex size-20 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-dashed text-center font-mono text-label-sm uppercase leading-tight ${tilt} ${stampStyle}`}
      >
        {stamp}
      </p>
      <figure
        className={`border-2 bg-surface-container-lowest p-2.5 text-primary motion-safe:group-hover/proof:scale-[1.018] ${tilt} ${cardStyle}`}
      >
        <div className="aspect-[4/3] overflow-hidden border border-primary bg-surface">
          {children}
        </div>
        <figcaption className="flex items-center justify-between gap-step-sm pt-step-sm font-mono text-label-sm uppercase">
          {caption}
          <Crosshair ring="stroke-primary" lines="stroke-secondary" />
        </figcaption>
      </figure>
    </div>
  );
}
