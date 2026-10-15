import Image from "next/image";
import { cn } from "@/lib/utils";

// Real material photos (Poly Haven / ambientCG, CC0) instead of an SVG turbulence filter:
// a static image costs nothing to repaint while cards scale on scroll. Loaded lazily, so the
// panels further down the page never compete with the first screen.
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
      className={cn("absolute inset-0", className)}
      // Veneer grain runs vertically in the source; turn it for horizontal panels
      style={vertical ? undefined : { transform: "rotate(90deg) scale(1.8)" }}
    >
      <Image
        src={tones[tone]}
        alt=""
        fill
        sizes="(min-width: 768px) 50vw, 100vw"
        className="object-cover"
        style={{
          objectPosition: `${(seed * 37) % 100}% ${(seed * 61) % 100}%`,
        }}
      />
    </div>
  );
}
