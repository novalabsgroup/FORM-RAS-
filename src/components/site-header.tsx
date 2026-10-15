"use client";

import { Menu, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import { useLenis } from "lenis/react";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { ButtonLink } from "@/components/ui/button";
import { ctaLabel, nav } from "@/lib/site";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const lenis = useLenis();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setSolid(y > 24);
    setHidden(y > prev && y > 400 && !open);
  });

  useEffect(() => {
    if (!open) return;
    // Freeze the page behind the open menu
    const root = document.documentElement;
    lenis?.stop();
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = "";
      lenis?.start();
    };
  }, [open, lenis]);

  return (
    <>
      <motion.header
        animate={{ y: hidden && !open ? "-110%" : 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 top-0 z-[var(--z-header)]"
      >
        <div
          className={cn(
            "ease-out-expo mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 transition-[background-color,box-shadow,margin,border-radius] duration-500 md:px-10",
            solid &&
              "bg-bg/95 mt-2 rounded-full shadow-[0_8px_30px_-16px_rgb(51_36_26/0.35)] md:mx-6 xl:mx-auto",
          )}
        >
          <a
            href="#"
            aria-label="Miras Form Mobilya, ana sayfa"
            className="shrink-0"
          >
            {/* Settles a touch smaller once the bar turns into the solid pill */}
            <Wordmark
              priority
              className={cn(
                "ease-out-expo origin-left text-[34px] transition-transform duration-500 md:text-[44px]",
                solid && "scale-[0.88]",
              )}
            />
          </a>
          <nav
            className="hidden items-center gap-9 lg:flex"
            aria-label="Ana menü"
          >
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-ink-soft hover:text-ink after:bg-walnut after:ease-out-expo relative text-[0.95rem] transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-right after:scale-x-0 after:transition-transform after:duration-500 hover:after:origin-left hover:after:scale-x-100"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="#iletisim" className="hidden h-11 sm:inline-flex">
              {ctaLabel}
            </ButtonLink>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
              className="text-ink ring-line grid size-11 place-items-center rounded-full ring-1 ring-inset lg:hidden"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="bg-surface fixed inset-0 z-[var(--z-menu)] flex flex-col justify-between px-5 pt-28 pb-10 lg:hidden"
            data-lenis-prevent
          >
            <nav className="flex flex-col gap-2" aria-label="Mobil menü">
              {nav.map((item, i) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.15 + i * 0.06,
                    duration: 0.6,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="font-display text-ink text-5xl font-light"
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>
            <ButtonLink
              href="#iletisim"
              size="lg"
              onClick={() => setOpen(false)}
              className="self-start"
            >
              {ctaLabel}
            </ButtonLink>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
