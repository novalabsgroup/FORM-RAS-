"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { ctaLabel } from "@/lib/site";
import { cn } from "@/lib/utils";

import { FrameSequence } from "./frame-sequence";

// Pre-rendered Cycles camera path (render/bedroom.py --animate 180 --samples 160)
const BEDROOM = { src: "/frames/bedroom", count: 180 };

const ease = [0.16, 1, 0.3, 1] as const;

function Line({
  children,
  delay,
}: {
  children: React.ReactNode;
  delay: number;
}) {
  return (
    <span className="-mb-[0.12em] block overflow-hidden pb-[0.16em]">
      <motion.span
        className="block"
        initial={{ y: "105%" }}
        animate={{ y: 0 }}
        transition={{ duration: 1.2, delay, ease }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Phase({
  progress,
  range,
  title,
  body,
}: {
  progress: MotionValue<number>;
  range: [number, number, number, number];
  title: string;
  body: string;
}) {
  const opacity = useTransform(progress, range, [0, 1, 1, 0]);
  const y = useTransform(progress, range, [50, 0, 0, -30]);
  const blur = useTransform(progress, range, [
    "blur(10px)",
    "blur(0px)",
    "blur(0px)",
    "blur(10px)",
  ]);
  return (
    <motion.div
      style={{ opacity, y, filter: blur }}
      className="absolute inset-x-0 bottom-0 max-w-2xl"
      aria-hidden
    >
      <h2 className="font-display text-4xl leading-[1.05] font-light tracking-tight text-balance text-[#f6ead9] md:text-6xl xl:text-7xl">
        {title}
      </h2>
      <p className="mt-5 max-w-lg text-base leading-relaxed text-[#e9dccb]/85 md:text-lg">
        {body}
      </p>
    </motion.div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;
  const [ready, setReady] = useState(false);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  const introOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);
  const introY = useTransform(scrollYProgress, [0, 0.08], [0, -50]);
  const introEvents = useTransform(scrollYProgress, (v) =>
    v < 0.05 ? "auto" : "none",
  );

  return (
    <section
      ref={ref}
      className={cn("relative", reduced ? "h-svh" : "h-[900vh]")}
    >
      <div className="bg-bg sticky top-0 h-svh overflow-hidden">
        {/* Full-bleed rendered room, scrubbed by scroll */}
        <div
          className={cn(
            "ease-out-expo absolute inset-0 transition-[opacity,transform] duration-[2s]",
            ready ? "scale-100 opacity-100" : "scale-[1.04] opacity-0",
          )}
        >
          <FrameSequence
            src={BEDROOM.src}
            count={BEDROOM.count}
            progress={scrollYProgress}
            onReady={() => setReady(true)}
          />
        </div>

        {/* Scrims keep the nav and copy legible over the render */}
        <div
          aria-hidden
          className="from-bg/80 pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b to-transparent"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[64%] bg-gradient-to-t from-[#140d08]/90 via-[#140d08]/45 to-transparent md:h-[58%]"
        />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-5 pb-16 md:px-10 md:pb-20">
          <div className="relative">
            <motion.div
              style={{
                opacity: introOpacity,
                y: introY,
                pointerEvents: introEvents,
              }}
            >
              <h1 className="font-display max-w-4xl text-[2.7rem] leading-[1.02] font-light tracking-tight text-[#f6ead9] sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
                <Line delay={0.35}>Ölçünüze göre mobilya,</Line>
                <Line delay={0.48}>
                  <span className="text-oak font-normal">
                    kendi atölyemizden.
                  </span>
                </Line>
              </h1>
              <div className="mt-7 flex flex-col gap-7 md:flex-row md:items-end md:justify-between md:gap-10">
                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1, delay: 0.75, ease }}
                  className="max-w-md text-base leading-relaxed text-[#e9dccb]/85 md:text-lg"
                >
                  Yatak odası, mutfak, ofis ve tüm ev mobilyalarını tasarlıyor,
                  üretiyor ve yerinde monte ediyoruz.
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1, delay: 0.9, ease }}
                  className="flex shrink-0 flex-wrap items-center gap-3"
                >
                  <ButtonLink
                    href="#iletisim"
                    className="bg-oak text-[#1d140e] hover:bg-[#f6ead9]"
                  >
                    {ctaLabel}
                  </ButtonLink>
                  <ButtonLink
                    href="#hizmetler"
                    variant="ghost"
                    className="text-[#f6ead9] ring-white/25 hover:bg-white/10"
                  >
                    Hizmetler
                  </ButtonLink>
                </motion.div>
              </div>
            </motion.div>

            {!reduced && (
              <>
                <Phase
                  progress={scrollYProgress}
                  range={[0.12, 0.2, 0.36, 0.44]}
                  title="Yatak odası, duvardan duvara."
                  body="Ceviz paneller, traverten ve bukle. Hepsi aynı dille, odanıza göre çizilir."
                />
                <Phase
                  progress={scrollYProgress}
                  range={[0.5, 0.58, 0.7, 0.77]}
                  title="Gömme dolap, ölçünüze göre."
                  body="Gizli aydınlatmalı niş raflar ve tavana kadar kapaklar. Atölyemizde üretilir, yerinde monte edilir."
                />
                <Phase
                  progress={scrollYProgress}
                  range={[0.82, 0.9, 0.998, 1]}
                  title="Her detay aynı ustalıkla."
                  body="Şifonyer, ayna ve komodinler aynı ceviz kaplamayla, tek bir bütün olarak tasarlanır."
                />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
