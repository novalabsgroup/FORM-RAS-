import { useId } from "react";
import { cn } from "@/lib/utils";

const tones = {
  oak: { base: "#c59b71", grain: [0.42, 0.27, 0.15] },
  walnut: { base: "#755234", grain: [0.2, 0.12, 0.06] },
  cream: { base: "#f3dfc7", grain: [0.66, 0.49, 0.32] },
} as const;

// Wood-grain surface drawn with an SVG turbulence filter: stretched noise reads as grain.
export function WoodGrain({
  tone = "oak",
  seed = 3,
  vertical = false,
  className,
}: {
  tone?: keyof typeof tones;
  seed?: number;
  vertical?: boolean;
  className?: string;
}) {
  const id = `grain-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { base, grain } = tones[tone];
  const [r, g, b] = grain;
  return (
    <svg
      aria-hidden
      className={cn("absolute inset-0 size-full", className)}
      preserveAspectRatio="none"
    >
      <filter id={id} x="0" y="0" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency={vertical ? "0.07 0.004" : "0.004 0.07"}
          numOctaves={4}
          seed={seed}
        />
        <feColorMatrix
          type="matrix"
          values={`0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 2.6 0 0 0 -1.05`}
        />
      </filter>
      <rect width="100%" height="100%" fill={base} />
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}
