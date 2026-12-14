const letters = [
  { id: "m", glyph: "m", style: "", nudge: "-rotate-2" },
  {
    id: "i",
    glyph: "i",
    style: "italic",
    nudge: "-translate-y-0.75 text-inverse-primary",
  },
  { id: "e", glyph: "e", style: "", nudge: "translate-y-0.5" },
  { id: "t1", glyph: "t", style: "", nudge: "-rotate-1" },
  { id: "t2", glyph: "t", style: "", nudge: "-translate-y-0.5" },
  { id: "e2", glyph: "e", style: "italic", nudge: "rotate-2" },
];

function Layer({
  className,
  isTop = false,
}: {
  className: string;
  isTop?: boolean;
}) {
  return (
    <span className={`block ${className}`}>
      {letters.map(({ id, glyph, style, nudge }) => (
        <span
          key={id}
          className={`inline-block ${style} ${isTop ? nudge : ""}`}
        >
          {glyph}
        </span>
      ))}
      <span
        className={`inline-block italic ${isTop ? "text-inverse-primary" : ""}`}
      >
        .
      </span>
    </span>
  );
}

export function FooterWordmark() {
  return (
    <p className="group/word w-fit select-none">
      <span className="sr-only">Miette</span>
      <span
        aria-hidden="true"
        className="relative block whitespace-nowrap font-bold font-display text-[clamp(4.5rem,16.5vw,14rem)] leading-[0.84] tracking-[-0.04em]"
      >
        <Layer className="absolute inset-0 -translate-x-1.5 translate-y-1.5 text-inverse-primary/45 transition-transform duration-surface-enter ease-surface-enter motion-safe:group-hover/word:-translate-x-0.5 motion-safe:group-hover/word:translate-y-0.5" />
        <Layer className="absolute inset-0 translate-x-1.5 -translate-y-1.25 text-secondary transition-transform duration-surface-enter ease-surface-enter motion-safe:group-hover/word:translate-x-0.5 motion-safe:group-hover/word:-translate-y-0.5" />
        <Layer className="relative text-on-primary" isTop />
      </span>
    </p>
  );
}
