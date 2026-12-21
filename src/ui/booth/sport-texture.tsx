import type { Sport } from "@/stats-store";

/**
 * The sport's own markings, drawn faintly behind the score bug: halfway line and centre circle,
 * a basketball key and arc, an octagon. Decorative only.
 */
export function SportTexture({ sport }: { sport: Sport }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="xMaxYMid slice" className="pointer-events-none absolute inset-0 h-full w-full text-accent opacity-[0.12]">
      {sport === "football" && (
        <g {...common}>
          <line x1="300" y1="-10" x2="300" y2="130" />
          <circle cx="300" cy="60" r="44" />
          <circle cx="300" cy="60" r="2" fill="currentColor" />
          <rect x="-10" y="20" width="60" height="80" />
        </g>
      )}
      {sport === "basketball" && (
        <g {...common}>
          <rect x="250" y="34" width="160" height="52" />
          <circle cx="250" cy="60" r="26" />
          <path d="M 410 -6 A 120 120 0 0 0 410 126" transform="translate(-200 0)" />
        </g>
      )}
      {sport === "ufc" && (
        <g {...common}>
          <polygon points="270,0 330,0 372,42 372,98 330,140 270,140 228,98 228,42" transform="translate(0 -10)" />
          <polygon points="285,25 315,25 336,46 336,74 315,95 285,95 264,74 264,46" />
        </g>
      )}
    </svg>
  );
}
