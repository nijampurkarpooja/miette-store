import Link from "next/link";

export function Wordmark({
  onClick,
  labelStyle = "lg:sr-only",
}: {
  onClick?: () => void;
  labelStyle?: string;
}) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="group/mark inline-flex min-h-10 items-center gap-step-sm"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-inverse-primary bg-surface-container-lowest transition-transform duration-surface-enter ease-surface-enter motion-safe:group-hover/mark:rotate-15 motion-safe:group-hover/mark:scale-106">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="size-6"
        >
          <circle
            cx="12.6"
            cy="12.6"
            r="7"
            strokeWidth="1.3"
            strokeDasharray="2.5 1.8"
            className="stroke-inverse-primary"
          />
          <circle
            cx="12"
            cy="12"
            r="7"
            strokeWidth="1.5"
            className="stroke-primary"
          />
          <circle cx="12" cy="12" r="2.8" className="fill-secondary" />
          <path
            d="M12 2v20M2 12h20"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="stroke-primary"
          />
        </svg>
      </span>
      <span className={`font-display text-headline-sm italic ${labelStyle}`}>
        miette.
      </span>
      <span className="sr-only">home</span>
    </Link>
  );
}
