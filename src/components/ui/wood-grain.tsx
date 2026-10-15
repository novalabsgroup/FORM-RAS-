import { cn } from "@/lib/utils";

// Real material photos (Poly Haven / ambientCG, CC0) instead of an SVG turbulence filter:
// a static background costs nothing to repaint while cards scale on scroll.
const tones = {
  oak: "/textures/oak.webp",
  walnut: "/textures/walnut.webp",
  cream: "/textures/cream.webp",
} as const;

export function WoodGrain({
  tone = "oak",
  seed = 3,
  vertical = false,
  className,
}: {
  tone?: keyof typeof tones;
  /** Shifts the crop so neighbouring panels don't show the same figure */
  seed?: number;
  vertical?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("absolute inset-0 bg-cover", className)}
      style={{
        backgroundImage: `url(${tones[tone]})`,
        backgroundPosition: `${(seed * 37) % 100}% ${(seed * 61) % 100}%`,
        // Veneer grain runs vertically in the source; turn it for horizontal panels
        ...(vertical ? {} : { transform: "rotate(90deg) scale(1.8)" }),
      }}
    />
  );
}
