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

// Which room is on stage; the switch happens mid-scroll (see room-scene timeline)
function RoomIndicator({ progress }: { progress: MotionValue<number> }) {
  const bedroom = useTransform(progress, [0.36, 0.48], [1, 0.35]);
  const kitchen = useTransform(progress, [0.48, 0.6], [0.35, 1]);
  const bar = useTransform(progress, [0, 1], [0, 1]);
  return (
    <div
      className="absolute bottom-8 left-5 flex items-center gap-5 md:left-10"
      aria-hidden
    >
      <motion.span
        style={{ opacity: bedroom }}
        className="font-display text-ink text-sm tracking-[0.2em]"
      >
        YATAK ODASI
      </motion.span>
      <span className="bg-line relative h-px w-16">
        <motion.span
          style={{ scaleX: bar }}
          className="bg-walnut absolute inset-0 origin-left"
        />
      </span>
      <motion.span
        style={{ opacity: kitchen }}
        className="font-display text-ink text-sm tracking-[0.2em]"
      >
        MUTFAK
      </motion.span>
    </div>
  );
}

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
        transition={{ duration: 1.1, delay, ease }}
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
  const y = useTransform(progress, range, [40, 0, 0, -40]);
  const blur = useTransform(progress, range, [
    "blur(8px)",
    "blur(0px)",
    "blur(0px)",
    "blur(8px)",
  ]);
  return (
    <motion.div
      style={{ opacity, y, filter: blur }}
      className="absolute inset-x-0 top-0 max-w-md"
      aria-hidden
    >
      <h2 className="font-display text-ink text-4xl leading-[1.05] font-light tracking-tight text-balance md:text-6xl">
        {title}
      </h2>
      <p className="text-ink-soft mt-5 max-w-sm text-base leading-relaxed md:text-lg">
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
  const inView = useInView(ref, { margin: "0px 0px 0px 0px" });
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  const introOpacity = useTransform(scrollYProgress, [0, 0.14], [1, 0]);
  const introY = useTransform(scrollYProgress, [0, 0.14], [0, -60]);
  const introEvents = useTransform(scrollYProgress, (v) =>
    v < 0.1 ? "auto" : "none",
  );

  return (
    <section
      ref={ref}
      className={cn("relative", reduced ? "h-svh" : "h-[420vh]")}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* Warm light pool behind the room */}
        <div
          aria-hidden
          className="absolute top-[30%] left-1/2 size-[90vmin] -translate-x-1/2 rounded-full opacity-70 blur-3xl lg:left-[70%]"
          style={{
            background:
              "radial-gradient(circle, var(--surface) 0%, transparent 65%)",
          }}
        />

        <div
          className={cn(
            "ease-out-expo absolute inset-0 transition-opacity duration-[1.6s]",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          <RoomScene
            progress={scrollYProgress}
            reduced={reduced}
            active={inView}
            onReady={() => setReady(true)}
          />
        </div>

        <div className="relative mx-auto flex h-full max-w-7xl flex-col px-5 pt-28 md:px-10 lg:justify-center lg:pt-0">
          <div className="relative lg:w-[52%]">
            <motion.div
              style={{
                opacity: introOpacity,
                y: introY,
                pointerEvents: introEvents,
              }}
            >
              <h1 className="font-display text-ink text-[2.6rem] leading-[1.02] font-light tracking-tight sm:text-6xl xl:text-[4.1rem]">
                <Line delay={0.15}>Ölçünüze göre mobilya,</Line>
                <Line delay={0.28}>
                  <span className="text-walnut font-normal">
                    kendi atölyemizden.
                  </span>
                </Line>
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.55, ease }}
                className="text-ink-soft mt-6 max-w-md text-base leading-relaxed md:text-lg"
              >
                Yatak odası, mutfak, ofis ve tüm ev mobilyalarını tasarlıyor,
                üretiyor ve yerinde monte ediyoruz.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.7, ease }}
                className="mt-9 flex flex-wrap items-center gap-3"
              >
                <ButtonLink href="#iletisim">{ctaLabel}</ButtonLink>
                <ButtonLink href="#hizmetler" variant="ghost">
                  Hizmetler
                </ButtonLink>
              </motion.div>
            </motion.div>

            {!reduced && (
              <>
                <Phase
                  progress={scrollYProgress}
                  range={[0.15, 0.22, 0.3, 0.38]}
                  title="Yatak odası, duvardan duvara."
                  body="Gömme gardırop, karyola ve komodin. Hepsi aynı malzeme ve aynı dille, odanıza göre çizilir."
                />
                <Phase
                  progress={scrollYProgress}
                  range={[0.6, 0.68, 0.99, 1]}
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
