"use client";

import { ReactLenis } from "lenis/react";

// Lenis smooth scrolling on its own rAF loop. lerp 0.14 keeps the glide but answers the wheel
// quickly; scroll-linked animations (Motion) read the smoothed position directly, so nothing
// else should add easing on top of it.
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis
      root
      options={{ autoRaf: true, lerp: 0.14, wheelMultiplier: 1 }}
    >
      {children}
    </ReactLenis>
  );
}
