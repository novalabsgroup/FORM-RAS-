"use client";

import {
  Drill,
  PackageOpen,
  Paintbrush,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { WoodGrain } from "@/components/ui/wood-grain";
import { cn } from "@/lib/utils";

const ease = [0.16, 1, 0.3, 1] as const;

const cells: {
  title: string;
  body: string;
  icon: LucideIcon;
  className: string;
  feature?: boolean;
}[] = [
  {
    title: "Restorasyon",
    body: "Çizik, kabarma ve solmuş cilayı gideriyor, ahşabı yeniden boyuyor ya da cilalıyoruz. Aileden kalan mobilyalar yeniden kullanılır hale geliyor.",
    icon: Paintbrush,
    className: "md:col-span-2 md:row-span-2",
    feature: true,
  },
  {
    title: "Tamir",
    body: "Kırık ayak, sarkan kapak, bozuk menteşe ve ray değişimi.",
    icon: Wrench,
    className: "md:col-span-2",
  },
  {
    title: "Söküm ve montaj",
    body: "Taşınırken mobilyalarınızı söküyor, yeni evinizde yeniden kuruyoruz.",
    icon: PackageOpen,
    className: "",
  },
  {
    title: "Hazır mobilya kurulumu",
    body: "Satın aldığınız mobilyaları kuruyor ve duvara sabitliyoruz.",
    icon: Drill,
    className: "",
  },
];

export function Restoration() {
  return (
    <section
      id="restorasyon"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-28 md:px-10 md:py-40"
    >
      <div className="max-w-2xl">
        <h2 className="font-display text-ink text-4xl font-light tracking-tight text-balance md:text-6xl">
          Mobilyanız eskidiyse, atmayın.
        </h2>
        <p className="text-ink-soft mt-5 max-w-xl text-base leading-relaxed md:text-lg">
          Onarım, yenileme, söküm ve kurulum işlerinde de yanınızdayız.
        </p>
      </div>

      <div className="mt-14 grid gap-4 md:mt-20 md:grid-cols-4 md:grid-rows-[repeat(2,minmax(15rem,auto))]">
        {cells.map((cell, i) => {
          const Icon = cell.icon;
          return (
            <motion.article
              key={cell.title}
              initial={{ clipPath: "inset(12% 0 0 0 round 24px)", opacity: 0 }}
              whileInView={{
                clipPath: "inset(0% 0 0 0 round 24px)",
                opacity: 1,
              }}
              viewport={{ once: true, margin: "-12% 0px" }}
              transition={{ duration: 1.1, delay: i * 0.08, ease }}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-3xl p-7 md:p-9",
                cell.feature
                  ? "text-cream min-h-[26rem]"
                  : "bg-surface ring-line ring-1",
                cell.className,
              )}
            >
              {cell.feature && (
                <>
                  <WoodGrain
                    tone="oak"
                    seed={14}
                    className="ease-out-expo transition-transform duration-[1.6s] group-hover:scale-105"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-[#3b2414]/85 via-[#3b2414]/30 to-transparent"
                  />
                </>
              )}
              <Icon
                aria-hidden
                strokeWidth={1.25}
                className={cn(
                  "relative size-8",
                  cell.feature ? "text-cream" : "text-walnut",
                )}
              />
              <div className="relative mt-10">
                <h3
                  className={cn(
                    "font-display font-light tracking-tight",
                    cell.feature
                      ? "text-4xl md:text-5xl"
                      : "text-ink text-2xl md:text-3xl",
                  )}
                >
                  {cell.title}
                </h3>
                <p
                  className={cn(
                    "mt-3 max-w-md leading-relaxed",
                    cell.feature
                      ? "text-cream/85 text-base md:text-lg"
                      : "text-ink-soft",
                  )}
                >
                  {cell.body}
                </p>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
