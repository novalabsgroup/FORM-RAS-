import Image from "next/image";
import { cn } from "@/lib/utils";

// Logo lockup (wood-grain mark + FORMIRAS), trimmed from public/logo.png. Height drives the size.
export function Wordmark({
  className,
  priority,
  sizes = "160px",
}: {
  className?: string;
  priority?: boolean;
  /** Rendered width, so the optimizer picks a small file */
  sizes?: string;
}) {
  return (
    <Image
      src="/brand/formiras.png"
      alt="Formiras, Miras Form Mobilya"
      width={1822}
      height={500}
      priority={priority}
      sizes={sizes}
      className={cn("h-9 w-auto select-none", className)}
      draggable={false}
    />
  );
}
