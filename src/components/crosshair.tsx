export function Crosshair({
  ring = "stroke-inverse-primary",
  lines = "stroke-on-primary",
}: {
  ring?: string;
  lines?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      strokeLinecap="round"
      className="size-3.5 shrink-0"
    >
      <circle cx="8" cy="8" r="5.5" className={ring} />
      <path d="M8 1v14M1 8h14" className={lines} />
    </svg>
  );
}
