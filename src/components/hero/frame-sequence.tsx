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

// Frames decoded ahead of / behind the playhead. Each one is a ready-to-blit bitmap at canvas
// size, so drawing never decodes or rescales on the main thread; frames further away are freed
// to keep memory flat (a full 1080p sequence decoded at once runs past a gigabyte).
const WINDOW = 24;
const MAX_DPR = 1.5;

// Draws a pre-rendered camera path onto a canvas, one frame per scroll position.
export function FrameSequence({
  src,
  count,
  progress,
  className,
  onReady,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sources = useRef<(HTMLImageElement | null)[]>([]);
  const bitmaps = useRef<(ImageBitmap | null)[]>([]);
  const pending = useRef(new Set<number>());
  const current = useRef(0);
  const generation = useRef(0);
  const natural = useRef({ w: 1920, h: 1080 });

  const draw = (index: number) => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !el.width) return;
    // Prefer a ready bitmap within a couple of frames: blitting it is instant
    for (let d = 0; d <= 2; d++) {
      const bm = bitmaps.current[index - d] ?? bitmaps.current[index + d];
      if (bm) {
        ctx.drawImage(bm, 0, 0, el.width, el.height);
        return;
      }
    }
    for (let d = 0; d < count; d++) {
      // No bitmap nearby yet: draw the encoded image directly (cover crop)
      const img = sources.current[index - d] ?? sources.current[index + d];
      if (img) {
        const scale = Math.max(
          el.width / img.naturalWidth,
          el.height / img.naturalHeight,
        );
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        ctx.drawImage(img, (el.width - w) / 2, (el.height - h) / 2, w, h);
        return;
      }
    }
  };

  const build = (i: number) => {
    const img = sources.current[i];
    const el = canvas.current;
    if (!img || !el?.width || bitmaps.current[i] || pending.current.has(i))
      return;
    pending.current.add(i);
    const gen = generation.current;
    // Cover crop in source pixels, resized once to the canvas
    const scale = Math.max(
      el.width / img.naturalWidth,
      el.height / img.naturalHeight,
    );
    const sw = el.width / scale;
    const sh = el.height / scale;
    createImageBitmap(
      img,
      (img.naturalWidth - sw) / 2,
      (img.naturalHeight - sh) / 2,
      sw,
      sh,
      {
        resizeWidth: el.width,
        resizeHeight: el.height,
        resizeQuality: "high",
      },
    )
      .then((bm) => {
        pending.current.delete(i);
        if (
          gen !== generation.current ||
          Math.abs(i - current.current) > WINDOW * 1.5
        ) {
          bm.close();
          return;
        }
        bitmaps.current[i] = bm;
        if (Math.abs(i - current.current) <= 1) draw(current.current);
      })
      .catch(() => pending.current.delete(i));
  };

  const refreshWindow = () => {
    const c = current.current;
    for (let d = 0; d <= WINDOW; d++) {
      if (c + d < count) build(c + d);
      if (d && c - d >= 0) build(c - d);
    }
    bitmaps.current.forEach((bm, i) => {
      if (bm && Math.abs(i - c) > WINDOW * 1.5) {
        bm.close();
        bitmaps.current[i] = null;
      }
    });
  };

  const resetBitmaps = () => {
    generation.current++;
    bitmaps.current.forEach((bm) => bm?.close());
    bitmaps.current = new Array(count).fill(null);
    pending.current.clear();
  };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      // Never draw more pixels than the cropped source holds, and cap high-DPI screens:
      // extra resolution here costs memory and fill rate, not visible detail.
      const cover = Math.max(
        el.clientWidth / natural.current.w,
        el.clientHeight / natural.current.h,
      );
      const dpr = Math.max(
        0.75,
        Math.min(window.devicePixelRatio || 1, MAX_DPR, 1 / cover),
      );
      const w = Math.round(el.clientWidth * dpr);
      const h = Math.round(el.clientHeight * dpr);
      if (w === el.width && h === el.height) return;
      el.width = w;
      el.height = h;
      resetBitmaps();
      draw(current.current);
      refreshWindow();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => {
      observer.disconnect();
      resetBitmaps();
    };
    // draw/refreshWindow only read refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    sources.current = new Array(count).fill(null);
    resetBitmaps();
    const load = (i: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = frameUrl(src, i);
        img.onload = () => {
          if (cancelled) return resolve();
          sources.current[i] = img;
          if (i === 0) {
            natural.current = { w: img.naturalWidth, h: img.naturalHeight };
            draw(current.current);
            onReady?.();
          }
          if (Math.abs(i - current.current) <= WINDOW) build(i);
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
          if (!sources.current[i]) batch.push(load(i));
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
    refreshWindow();
  });

  return (
    <canvas
      ref={canvas}
      className={cn("block size-full", className)}
      aria-hidden
    />
  );
}
