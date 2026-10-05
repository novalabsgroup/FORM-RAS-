import { cn } from "@/lib/utils";

// Text version of the logo lockup until the vector logo file is added.
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex flex-col items-center leading-none",
        className,
      )}
    >
      <span className="sr-only">Miras Form Mobilya</span>
      <span
        aria-hidden
        className="font-display text-walnut text-[1.35rem] font-light tracking-[0.42em]"
      >
        MIRΛS
      </span>
      <span
        aria-hidden
        className="font-display text-ink-soft mt-1 mr-[-0.55em] text-[0.5rem] font-medium tracking-[0.55em]"
      >
        FORM MOBİLYA
      </span>
    </span>
  );
}
