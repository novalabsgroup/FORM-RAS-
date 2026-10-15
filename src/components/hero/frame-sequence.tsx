"use client";

import { useMotionValueEvent, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Folder under /public, e.g. "/frames/bedroom" */
  src: string;
  /** Lighter set of the same frames for phones (max-width 767px) */
  mobileSrc?: string;
  count: number;
  progress: MotionValue<number>;
  /** Fetch nothing until the canvas comes within reach of the viewport */
  lazy?: boolean;
  className?: string;
  onReady?: () => void;
};

const PHONE = "(max-width: 767px)";

const frameUrl = (src: string, i: number) =>
  `${src}/f_${String(i + 1).padStart(4, "0")}.webp`;

// Frames are fetched as encoded blobs (small) and decoded with createImageBitmap(blob), which
// runs off the main thread, straight to canvas size. Only a window of frames around the
// playhead is kept decoded; nothing is ever decoded or rescaled while the page scrolls.
const WINDOW = 30;
const MAX_WIDTH = 1600;
const MAX_DPR = 1.5;

export function FrameSequence({
  src,
  mobileSrc,
  count,
  progress,
  lazy = false,
  className,
  onReady,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const blobs = useRef<(Blob | null)[]>([]);
  const bitmaps = useRef<(ImageBitmap | null)[]>([]);
  const pending = useRef(new Set<number>());
  const current = useRef(0);
  const drawn = useRef(-1);
  const generation = useRef(0);
  const natural = useRef<{ w: number; h: number } | null>(null);

  const draw = (index: number) => {
    const el = canvas.current;
    const ctx = el?.getContext("2d", { alpha: false });
    if (!el || !ctx || !el.width) return;
    // Exact frame, or the nearest decoded one; otherwise keep what's on screen
    for (let d = 0; d <= 8; d++) {
      for (const i of [index - d, index + d]) {
        const bm = bitmaps.current[i];
        if (bm) {
          if (drawn.current === i) return;
          ctx.drawImage(bm, 0, 0, el.width, el.height);
          drawn.current = i;
          return;
        }
      }
    }
  };

  const build = (i: number) => {
    const blob = blobs.current[i];
    const el = canvas.current;
    const size = natural.current;
    if (!blob || !size || !el?.width) return;
    if (bitmaps.current[i] || pending.current.has(i)) return;
    pending.current.add(i);
    const gen = generation.current;
    // Cover crop in source pixels, decoded and resized in one off-thread step
    const scale = Math.max(el.width / size.w, el.height / size.h);
    const sw = el.width / scale;
    const sh = el.height / scale;
    createImageBitmap(blob, (size.w - sw) / 2, (size.h - sh) / 2, sw, sh, {
      resizeWidth: el.width,
      resizeHeight: el.height,
      resizeQuality: "medium",
    })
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
        if (Math.abs(i - current.current) <= 8) {
          drawn.current = -1;
          draw(current.current);
        }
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

  const sizeCanvas = () => {
    const el = canvas.current;
    const size = natural.current;
    if (!el || !size) return;
    // Never more pixels than the cropped source holds, nor than MAX_WIDTH / MAX_DPR:
    // beyond that it only costs memory and decode time.
    const cover = Math.max(el.clientWidth / size.w, el.clientHeight / size.h);
    const dpr = Math.max(
      0.5,
      Math.min(
        window.devicePixelRatio || 1,
        MAX_DPR,
        1 / cover,
        MAX_WIDTH / el.clientWidth,
      ),
    );
    const w = Math.round(el.clientWidth * dpr);
    const h = Math.round(el.clientHeight * dpr);
    if (w === el.width && h === el.height) return;
    el.width = w;
    el.height = h;
    generation.current++;
    bitmaps.current.forEach((bm) => bm?.close());
    bitmaps.current = new Array(count).fill(null);
    pending.current.clear();
    drawn.current = -1;
    refreshWindow();
  };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const observer = new ResizeObserver(sizeCanvas);
    observer.observe(el);
    return () => {
      observer.disconnect();
      bitmaps.current.forEach((bm) => bm?.close());
    };
    // sizeCanvas only reads refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    blobs.current = new Array(count).fill(null);
    bitmaps.current = new Array(count).fill(null);
    const folder =
      mobileSrc && window.matchMedia(PHONE).matches ? mobileSrc : src;

    const load = async (i: number) => {
      try {
        const res = await fetch(frameUrl(folder, i));
        if (!res.ok || cancelled) return;
        blobs.current[i] = await res.blob();
        if (cancelled) return;
        if (!natural.current) {
          const probe = await createImageBitmap(blobs.current[i]!);
          natural.current = { w: probe.width, h: probe.height };
          probe.close();
          sizeCanvas();
        }
        if (Math.abs(i - current.current) <= WINDOW) build(i);
        if (i === 0) onReady?.();
      } catch {
        // A missing frame just falls back to its neighbours
      }
    };

    // A few requests in flight at a time keeps the near frames ahead of the far ones
    const drain = (queue: number[]) =>
      Promise.all(
        Array.from({ length: 6 }, async () => {
          while (queue.length && !cancelled) await load(queue.shift()!);
        }),
      );
    // The far frames wait for the page itself to finish loading, so they never compete with it
    const pageLoaded = () =>
      new Promise<void>((resolve) => {
        const idle = () =>
          "requestIdleCallback" in window
            ? requestIdleCallback(() => resolve(), { timeout: 2000 })
            : setTimeout(resolve, 200);
        if (document.readyState === "complete") idle();
        else window.addEventListener("load", idle, { once: true });
      });

    const run = async () => {
      // Only the opening frame competes with the page; the rest follows once it has loaded
      await load(0);
      await pageLoaded();
      // Frames right after the start first, then a coarse pass over the whole path, then the gaps
      const near: number[] = [];
      for (let i = 1; i <= WINDOW && i < count; i++) near.push(i);
      await drain(near);
      const far: number[] = [];
      for (const step of [8, 4, 2, 1])
        for (let i = WINDOW + 1; i < count; i += step)
          if (!far.includes(i)) far.push(i);
      await drain(far);
    };

    let observer: IntersectionObserver | undefined;
    if (lazy && canvas.current) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer?.disconnect();
          run();
        },
        { rootMargin: "150% 0px" },
      );
      observer.observe(canvas.current);
    } else run();
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, mobileSrc, count, lazy]);

  // Lenis already smooths the scroll position; reading it directly keeps the camera locked to
  // the page with no extra lag.
  useMotionValueEvent(progress, "change", (p) => {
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
