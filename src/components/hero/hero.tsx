"use client";

import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { ctaLabel } from "@/lib/site";
import { cn } from "@/lib/utils";

const RoomScene = dynamic(() => import("./room-scene"), { ssr: false });

const ease = [0.16, 1, 0.3, 1] as const;

// Which room is on stage; the swap happens mid-scroll (see room-scene timeline)
function RoomIndicator({ progress }: { progress: MotionValue<number> }) {
  const bedroom = useTransform(progress, [0.44, 0.47], [1, 0.4]);
  const kitchen = useTransform(progress, [0.45, 0.48], [0.4, 1]);
  const bar = useTransform(progress, [0, 1], [0, 1]);
  return (
    <div
      className="absolute right-5 bottom-8 hidden items-center gap-5 md:right-10 md:flex"
      aria-hidden
    >
      <motion.span
        style={{ opacity: bedroom }}
        className="font-display text-ink text-xs tracking-[0.25em]"
      >
        YATAK ODASI
      </motion.span>
      <span className="bg-line relative h-px w-20">
        <motion.span
          style={{ scaleX: bar }}
          className="bg-walnut absolute inset-0 origin-left"
        />
      </span>
      <motion.span
        style={{ opacity: kitchen }}
        className="font-display text-ink text-xs tracking-[0.25em]"
      >
        MUTFAK
      </motion.span>
    </div>
  );
}

function CutShade({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(
    progress,
    [0.42, 0.455, 0.465, 0.5],
    [0, 0.92, 0.92, 0],
  );
  return (
    <motion.div
      aria-hidden
      style={{ opacity }}
      className="pointer-events-none absolute inset-0 bg-[#120c08]"
    />
  );
}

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
      <h2 className="font-display text-ink text-4xl leading-[1.05] font-light tracking-tight text-balance md:text-6xl xl:text-7xl">
        {title}
      </h2>
      <p className="text-ink-soft mt-5 max-w-lg text-base leading-relaxed md:text-lg">
        {body}
      </p>
    </motion.div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;
  const [ready, setReady] = useState(false);
  // Stop rendering the WebGL scene once the hero has scrolled away
  const inView = useInView(ref);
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
      className={cn("relative", reduced ? "h-svh" : "h-[680vh]")}
    >
      <div className="bg-bg sticky top-0 h-svh overflow-hidden">
        {/* Full-bleed 3D room */}
        <div
          className={cn(
            "ease-out-expo absolute inset-0 transition-[opacity,transform] duration-[2s]",
            ready ? "scale-100 opacity-100" : "scale-[1.04] opacity-0",
          )}
        >
          <RoomScene
            progress={scrollYProgress}
            reduced={reduced}
            active={inView}
            onReady={() => setReady(true)}
          />
        </div>

        {/* Shade over the cut between rooms, as the camera passes through walnut */}
        {!reduced && <CutShade progress={scrollYProgress} />}

        {/* Scrims keep the nav and copy legible over the render */}
        <div
          aria-hidden
          className="from-bg/80 pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b to-transparent"
        />
        <div
          aria-hidden
          className="from-bg via-bg/75 pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t to-transparent md:h-[55%]"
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
              <h1 className="font-display text-ink max-w-4xl text-[2.7rem] leading-[1.02] font-light tracking-tight sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
                <Line delay={0.35}>Ölçünüze göre mobilya,</Line>
                <Line delay={0.48}>
                  <span className="text-walnut font-normal">
                    kendi atölyemizden.
                  </span>
                </Line>
              </h1>
              <div className="mt-7 flex flex-col gap-7 md:flex-row md:items-end md:justify-between md:gap-10">
                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1, delay: 0.75, ease }}
                  className="text-ink-soft max-w-md text-base leading-relaxed md:text-lg"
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
                  <ButtonLink href="#iletisim">{ctaLabel}</ButtonLink>
                  <ButtonLink href="#hizmetler" variant="ghost">
                    Hizmetler
                  </ButtonLink>
                </motion.div>
              </div>
            </motion.div>

            {!reduced && (
              <>
                <Phase
                  progress={scrollYProgress}
                  range={[0.08, 0.13, 0.32, 0.38]}
                  title="Yatak odası, duvardan duvara."
                  body="Gömme gardırop, karyola ve komodin. Hepsi aynı malzeme ve aynı dille, odanıza göre çizilir."
                />
                <Phase
                  progress={scrollYProgress}
                  range={[0.5, 0.54, 0.64, 0.7]}
                  title="Her oda, baştan sona bizden."
                  body="Ölçü, tasarım, üretim ve montaj. Tek atölye, tek ekip."
                />
                <Phase
                  progress={scrollYProgress}
                  range={[0.76, 0.82, 0.998, 1]}
                  title="Mutfak, her santimiyle sizin."
                  body="Ada, kiler ve alt ve üst dolaplar. Alanınıza göre tasarlanır, atölyemizde üretilir."
                />
              </>
            )}
          </div>
        </div>

        {!reduced && <RoomIndicator progress={scrollYProgress} />}
      </div>
    </section>
  );
}
