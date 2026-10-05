"use client";

import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef } from "react";

const text =
  "Her mobilyayı ölçünüze göre çiziyor, kendi atölyemizde üretiyor ve evinize kadar getirip kuruyoruz. Eskiyen mobilyalarınızı da onarıp yeniden kullanılır hale getiriyoruz.";

function Word({
  children,
  progress,
  range,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className="mr-[0.25em] inline-block">
      {children}
    </motion.span>
  );
}

// Words fill in as the paragraph moves through the viewport
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });
  const words = text.split(" ");

  return (
    <section className="mx-auto max-w-6xl px-5 py-32 md:px-10 md:py-48">
      <p
        ref={ref}
        aria-label={text}
        className="font-display text-ink text-[1.9rem] leading-[1.2] font-light tracking-tight md:text-5xl md:leading-[1.15]"
      >
        {words.map((word, i) => (
          <Word
            key={i}
            progress={scrollYProgress}
            range={[i / words.length, (i + 1) / words.length]}
          >
            {word}
          </Word>
        ))}
      </p>
    </section>
  );
}
