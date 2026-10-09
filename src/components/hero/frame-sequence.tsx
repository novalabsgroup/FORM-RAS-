"use client";

import { useMotionValueEvent, useSpring, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Folder under /public, e.g. "/frames/bedroom" */
  src: string;
  count: number;
  progress: MotionValue<number>;
  className?: string;
  onReady?: () => void;
};

const frameUrl = (src: string, i: number) =>
  `${src}/f_${String(i + 1).padStart(4, "0")}.webp`;

// Draws a pre-rendered camera path onto a canvas, one frame per scroll position.
// The first frame loads first; the rest stream in and the nearest loaded frame is shown meanwhile.
export function FrameSequence({
  src,
  count,
  progress,
  className,
  onReady,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const current = useRef(0);

  const draw = (index: number) => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let img: HTMLImageElement | null = null;
    for (let d = 0; d < count && !img; d++) {
      img = images.current[index - d] ?? images.current[index + d] ?? null;
    }
    if (!img) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    // object-fit: cover
    const scale = Math.max(
      el.width / img.naturalWidth,
      el.height / img.naturalHeight,
    );
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (el.width - w) / 2, (el.height - h) / 2, w, h);
  };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      // Never draw bigger than the source frames: upscaling past 1920 px adds cost, not detail
      const dpr = Math.max(
        1,
        Math.min(window.devicePixelRatio || 1, 1920 / el.clientWidth),
      );
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      draw(current.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
    // draw only reads refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    images.current = new Array(count).fill(null);
    const load = (i: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = frameUrl(src, i);
        img.onload = async () => {
          // Decode off the main thread now, so the first draw of this frame doesn't stutter
          await img.decode().catch(() => {});
          if (cancelled) return resolve();
          images.current[i] = img;
          if (i === 0) onReady?.();
          if (Math.abs(i - current.current) <= 1) draw(current.current);
          resolve();
        };
        img.onerror = () => resolve();
      });

    (async () => {
      await load(0);
      // Coarse pass first so the whole path is scrubbable early, then fill the gaps
      for (const step of [8, 4, 2, 1]) {
        const batch: Promise<void>[] = [];
        for (let i = 0; i < count; i += step)
          if (!images.current[i]) batch.push(load(i));
        await Promise.all(batch);
        if (cancelled) return;
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, count]);

  // A light spring on top of Lenis: quick flicks still pass through every frame, but the
  // camera keeps up with the finger instead of trailing behind it.
  const eased = useSpring(progress, {
    stiffness: 220,
    damping: 32,
    mass: 0.35,
  });

  useMotionValueEvent(eased, "change", (p) => {
    const index = Math.min(count - 1, Math.max(0, Math.round(p * (count - 1))));
    if (index === current.current) return;
    current.current = index;
    draw(index);
  });

  return (
    <canvas
      ref={canvas}
      className={cn("block size-full", className)}
      aria-hidden
    />
  );
}
