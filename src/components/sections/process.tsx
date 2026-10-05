"use client";

import {
  Hammer,
  PencilRuler,
  Ruler,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { WoodGrain } from "@/components/ui/wood-grain";

const steps: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: "Keşif ve ölçü",
    body: "Evinize geliyor, alanı ölçüyor ve ihtiyaçlarınızı dinliyoruz.",
    icon: Ruler,
  },
  {
    title: "Tasarım",
    body: "Ölçülere göre çizim hazırlıyor, malzeme ve rengi birlikte seçiyoruz.",
    icon: PencilRuler,
  },
  {
    title: "Üretim",
    body: "Onayınızın ardından mobilyanız atölyemizde üretiliyor.",
    icon: Hammer,
  },
  {
    title: "Montaj ve teslim",
    body: "Ekibimiz getiriyor, kuruyor ve alanı temiz teslim ediyor.",
    icon: Truck,
  },
];

function StepPanel({
  step,
  index,
}: {
  step: (typeof steps)[number];
  index: number;
}) {
  const Icon = step.icon;
  return (
    <li className="bg-surface ring-line relative flex shrink-0 flex-col justify-between overflow-hidden rounded-3xl p-8 ring-1 md:h-[62vh] md:w-[min(34vw,460px)] md:p-10">
      <div className="flex items-start justify-between">
        <span className="font-display text-walnut text-7xl leading-none font-extralight tabular-nums md:text-8xl">
          {index + 1}
        </span>
        <Icon aria-hidden strokeWidth={1.25} className="text-walnut size-8" />
      </div>
      <div className="mt-16 md:mt-0">
        <h3 className="font-display text-ink text-3xl font-light tracking-tight md:text-4xl">
          {step.title}
        </h3>
        <p className="text-ink-soft mt-3 max-w-xs text-base leading-relaxed">
          {step.body}
        </p>
      </div>
    </li>
  );
}

export function Process() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const [distance, setDistance] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      if (track.current)
        setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0.05, 0.95], [0, -distance]);
  const smoothX = useSpring(x, { stiffness: 120, damping: 30, mass: 0.4 });
  const bar = useTransform(scrollYProgress, [0.05, 0.95], [0, 1]);

  return (
    <section
      id="surec"
      ref={section}
      className="relative mt-24 scroll-mt-0 md:mt-32 md:h-[250vh]"
    >
      {/* Desktop: pinned horizontal pan */}
      <div className="sticky top-0 hidden h-svh flex-col justify-center overflow-hidden md:flex">
        <motion.ol
          ref={track}
          style={{ x: smoothX }}
          className="flex items-stretch gap-6 pr-10 pl-10"
        >
          <li className="relative flex w-[min(40vw,560px)] shrink-0 flex-col justify-end overflow-hidden rounded-3xl p-10">
            <WoodGrain tone="walnut" seed={8} vertical />
            <div className="relative">
              <h2 className="font-display text-cream text-6xl font-light tracking-tight">
                Ölçüden montaja.
              </h2>
              <p className="text-cream/80 mt-5 max-w-sm text-lg leading-relaxed">
                Tek bir ekip, baştan sona. Dört adımda mobilyanız evinizde.
              </p>
            </div>
          </li>
          {steps.map((step, i) => (
            <StepPanel key={step.title} step={step} index={i} />
          ))}
        </motion.ol>
        <div className="bg-line mx-10 mt-10 h-px">
          <motion.div
            style={{ scaleX: bar }}
            className="bg-walnut h-px origin-left"
          />
        </div>
      </div>

      {/* Mobile: vertical stack */}
      <div className="px-5 md:hidden">
        <div className="relative overflow-hidden rounded-3xl p-7 pt-24">
          <WoodGrain tone="walnut" seed={8} vertical />
          <div className="relative">
            <h2 className="font-display text-cream text-4xl font-light tracking-tight">
              Ölçüden montaja.
            </h2>
            <p className="text-cream/80 mt-4 text-base leading-relaxed">
              Tek bir ekip, baştan sona. Dört adımda mobilyanız evinizde.
            </p>
          </div>
        </div>
        <ol className="mt-4 flex flex-col gap-4">
          {steps.map((step, i) => (
            <StepPanel key={step.title} step={step} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
}
