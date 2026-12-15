"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import { crafts } from "@/content/crafts";

type Choice = "all" | "open" | (typeof crafts)[number]["id"];

const choices: { id: Choice; label: string }[] = [
  { id: "all", label: "All" },
  ...crafts,
  { id: "open", label: "Open Table" },
];

const CraftContext = createContext<{
  choice: Choice;
  setChoice: (choice: Choice) => void;
} | null>(null);

export function CraftFilter({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<Choice>("all");
  return (
    <CraftContext value={{ choice, setChoice }}>
      <div data-craft={choice}>
        <p role="status" className="sr-only">
          {`Showing ${choices.find(({ id }) => id === choice)?.label}`}
        </p>
        {children}
      </div>
    </CraftContext>
  );
}

export function CraftPills({ available }: { available: string[] }) {
  const context = useContext(CraftContext);
  if (!context) throw new Error("CraftPills needs a CraftFilter");
  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-step-sm border-0 p-0 pt-step-xs">
      <legend className="sr-only">Filter by craft</legend>
      {choices
        .filter(
          ({ id }) => id === "all" || id === "open" || available.includes(id),
        )
        .map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={context.choice === id}
            onClick={() => context.setChoice(id)}
            className={`min-h-10 border-2 border-primary px-4 py-2 font-mono text-label-sm uppercase transition-colors ${
              context.choice === id
                ? "bg-primary text-on-primary"
                : "bg-surface text-primary hover:bg-tertiary-container"
            }`}
          >
            {label}
          </button>
        ))}
    </fieldset>
  );
}
