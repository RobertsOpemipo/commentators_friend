/**
 * The Spotter mark: an S built like a scoreboard digit. Its three horizontal segments are the three
 * sports (football green, basketball orange, UFC red) and stay in those colours everywhere, booths
 * included. The two short verticals follow the text colour.
 */
const SEGMENTS: { x: number; y: number; w: number; h: number; fill?: string; join?: boolean }[] = [
  { x: 26, y: 8, w: 50, h: 13, fill: "#2bd46a" },
  { x: 13, y: 24, w: 13, h: 18, join: true },
  { x: 26, y: 44, w: 50, h: 13, fill: "#ff7a1a" },
  { x: 76, y: 60, w: 13, h: 18, join: true },
  { x: 26, y: 80, w: 50, h: 13, fill: "#ff3b47" },
];

export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`logo-mark ${className}`} aria-hidden="true" focusable="false">
      <g transform="translate(8 0) skewX(-8)">
        {SEGMENTS.map((s) => (
          <rect
            key={`${s.x}-${s.y}`}
            x={s.x}
            y={s.y}
            width={s.w}
            height={s.h}
            rx={3}
            fill={s.fill ?? "currentColor"}
            data-join={s.join || undefined}
            style={{ "--i": ORDER.indexOf(SEGMENTS.indexOf(s)) } as React.CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}

/** Build order on hover: the three sports, then the two joins. */
const ORDER = [0, 2, 4, 1, 3];

/** Mark + name, as used in every page header. Hover rebuilds the mark. */
export function Wordmark({ size = "text-xl" }: { size?: string }) {
  return (
    <span className={`logo-hover inline-flex items-center gap-2 semi-condensed font-extrabold tracking-tight ${size}`}>
      <LogoMark className="size-[1.1em]" />
      Spotter
    </span>
  );
}
