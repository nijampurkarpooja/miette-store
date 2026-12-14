export function FooterMarks({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-step-lg *:size-14 *:transition-transform *:duration-surface-enter *:ease-surface-enter lg:*:size-20 ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        strokeWidth="1.5"
        className="motion-safe:hover:-translate-x-1.5 motion-safe:hover:-rotate-12"
      >
        <path
          d="M32 58V26M32 46c-9-1-13-6-13-12 8 1 12 5 13 12Zm0-4c8-1 12-6 12-12-7 1-11 5-12 12Z"
          className="stroke-on-primary"
        />
        <g className="fill-secondary stroke-on-primary">
          <circle cx="32" cy="10" r="6" />
          <circle cx="41" cy="18" r="6" />
          <circle cx="32" cy="26" r="6" />
          <circle cx="23" cy="18" r="6" />
        </g>
        <circle cx="32" cy="18" r="5" className="fill-inverse-primary" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="motion-safe:hover:translate-x-1.5 motion-safe:hover:rotate-12"
      >
        <path
          d="M15 28h28v12a14 12 0 0 1-28 0Z"
          className="fill-surface-variant stroke-on-primary"
        />
        <path
          d="M43 31h3a6 6 0 0 1 0 12h-4M12 56h34"
          className="stroke-on-primary"
        />
        <path
          d="M22 21c-3-4 3-6 0-11M30 21c-3-4 3-6 0-11M38 21c-3-4 3-6 0-11"
          className="stroke-inverse-primary"
        />
        <path d="M16 36h26" className="stroke-primary" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="motion-safe:hover:-translate-y-1 motion-safe:hover:-rotate-45"
      >
        <circle
          cx="33"
          cy="33"
          r="18"
          strokeDasharray="4 3"
          className="stroke-secondary"
        />
        <circle cx="32" cy="32" r="18" className="stroke-inverse-primary" />
        <circle cx="32" cy="32" r="7" className="stroke-on-primary" />
        <path d="M32 6v52M6 32h52" className="stroke-on-primary" />
        <circle cx="32" cy="32" r="3" className="fill-secondary" />
      </svg>
    </div>
  );
}
