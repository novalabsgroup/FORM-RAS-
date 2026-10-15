import Image from "next/image";
import { cn } from "@/lib/utils";

const TAGLINE = "Form Mobilya".toLocaleUpperCase("tr");

// Logo lockup (wood-grain mark + FORMIRAS, trimmed from public/logo.png) with FORM MOBİLYA set
// in the space under the lettering. Everything is sized in em: the font size is the logo height.
// The FORMIRAS lettering spans 26.1%..99.6% of the image width and ends at 77.6% of its height.
export function Wordmark({
  className,
  priority,
  sizes = "170px",
}: {
  className?: string;
  priority?: boolean;
  /** Rendered width, so the optimizer picks a small file */
  sizes?: string;
}) {
  return (
    <span className={cn("relative inline-block text-[40px]", className)}>
      <Image
        src="/brand/formiras.png"
        alt="Formiras, Miras Form Mobilya"
        width={1822}
        height={500}
        priority={priority}
        sizes={sizes}
        className="block h-[1em] w-auto select-none"
        draggable={false}
      />
      <span
        aria-hidden
        className="font-display text-walnut absolute right-[0.4%] bottom-[0.02em] left-[26.1%] flex justify-between text-[0.17em] leading-none font-medium select-none"
      >
        {[...TAGLINE].map((ch, i) => (
          <span key={i} className={ch === " " ? "w-[0.6em]" : undefined}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
