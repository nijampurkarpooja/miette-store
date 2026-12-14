import type { ReactNode } from "react";

function Art({
  viewBox,
  className = "size-full",
  children,
}: {
  viewBox: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ChaiAndStems() {
  return (
    <Art viewBox="0 0 320 240">
      <circle cx="214" cy="84" r="52" className="fill-surface-variant" />
      <path d="M24 196h272" className="stroke-primary" />
      <path
        d="M112 140c-4-34-18-56-34-70M118 140c2-42 8-68 20-90M124 140c10-28 26-42 46-50"
        className="stroke-primary"
      />
      <circle cx="76" cy="66" r="14" className="fill-secondary" />
      <circle cx="139" cy="46" r="16" className="fill-inverse-primary" />
      <circle cx="173" cy="88" r="11" className="fill-secondary" />
      <path
        d="M98 112c-18 0-26-10-28-20 16-2 26 6 28 20Z"
        className="fill-surface-variant stroke-primary"
      />
      <path d="M96 138h44l-6 58h-32Z" className="fill-primary stroke-primary" />
      <path
        d="M184 140h62v24a31 31 0 0 1-62 0Z"
        className="fill-surface-container-lowest stroke-primary"
      />
      <path d="M246 148h8a12 12 0 0 1 0 24h-12" className="stroke-primary" />
      <path d="M186 156h58" className="stroke-secondary" />
      <path
        d="M200 126c-7-9 7-15 0-25M216 126c-7-9 7-15 0-25M232 126c-7-9 7-15 0-25"
        className="stroke-inverse-primary"
      />
    </Art>
  );
}

const numeral = "col-start-1 row-start-1";

export function LostScrap() {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-step-sm">
      <p
        aria-hidden="true"
        className="grid select-none font-bold font-display text-[clamp(4.5rem,11vw,7.5rem)] leading-none tracking-[-0.04em]"
      >
        <span
          className={`-translate-x-1 translate-y-1 text-inverse-primary ${numeral}`}
        >
          404
        </span>
        <span
          className={`translate-x-1 -translate-y-1 text-secondary ${numeral}`}
        >
          404
        </span>
        <span className={`relative text-primary ${numeral}`}>404</span>
      </p>
      <Art viewBox="0 0 240 80" className="h-1/3 w-3/4">
        <path
          d="M84 10l74 6-6 56-72-4Z"
          className="fill-surface-container-lowest stroke-primary"
        />
        <path d="M114 62c2-18 8-30 18-40" className="stroke-primary" />
        <circle cx="134" cy="20" r="8" className="fill-secondary" />
        <path
          d="M118 44c-12 0-18-6-20-14 12-2 18 4 20 14Z"
          className="fill-surface-variant stroke-primary"
        />
        <path
          d="M8 70c24-14 44 6 66-6"
          strokeDasharray="4 6"
          className="stroke-primary"
        />
        <circle cx="30" cy="34" r="4" className="fill-inverse-primary" />
        <circle cx="190" cy="50" r="5" className="fill-secondary" />
        <circle cx="212" cy="26" r="3" className="fill-primary" />
      </Art>
    </div>
  );
}

export function SlippedDrum() {
  return (
    <Art viewBox="0 0 320 240">
      <path
        d="M92 46l142-14 12 132-144 10Z"
        strokeDasharray="5 5"
        className="fill-inverse-primary/25 stroke-inverse-primary"
      />
      <g className="rotate-3 origin-center">
        <path
          d="M96 90v52c0 20 29 36 64 36s64-16 64-36V90"
          className="fill-surface-container-lowest stroke-primary"
        />
        <ellipse
          cx="160"
          cy="90"
          rx="64"
          ry="34"
          className="fill-surface-variant stroke-primary"
        />
        <ellipse
          cx="160"
          cy="90"
          rx="22"
          ry="12"
          className="fill-secondary stroke-primary"
        />
        <circle
          cx="160"
          cy="90"
          r="4"
          className="fill-surface-container-lowest"
        />
        <path
          d="M97 122c4 18 30 30 63 30s59-12 63-30"
          strokeDasharray="6 5"
          className="stroke-secondary"
        />
        <path
          d="M97 138c4 18 30 30 63 30s59-12 63-30"
          className="stroke-inverse-primary"
        />
      </g>
      <path d="M142 192h36v28h-36Z" className="fill-primary" />
      <path
        d="M154 199v14M166 199v14"
        strokeWidth="4"
        className="stroke-inverse-primary"
      />
      <circle cx="58" cy="160" r="7" className="fill-inverse-primary" />
      <circle cx="262" cy="70" r="8" className="fill-secondary" />
    </Art>
  );
}
