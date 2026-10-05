@AGENTS.md

# Fomiras

Premium marketing website. **Site language: Turkish (`lang="tr"`)** — all UI copy is in Turkish. The owner communicates in Arabic.

## Stack

- Next.js 16 (App Router, `src/` dir, Turbopack) + TypeScript + Tailwind CSS v4
- Animation: `motion` (import from `motion/react`) for component/UI motion; `gsap` + `@gsap/react` (`useGSAP`) + ScrollTrigger for scroll-driven/timeline work
- Smooth scroll: Lenis, wired to GSAP's ticker in `src/components/providers/smooth-scroll.tsx`
- Utilities: `cn()` in `src/lib/utils.ts` (clsx + tailwind-merge), `class-variance-authority` for variants, `lucide-react` icons
- Fonts via `next/font` — always include the `latin-ext` subset (Turkish ğ ş ı İ)

## Rules

- Respect `prefers-reduced-motion` in every animation.
- Use Turkish-aware casing (`toLocaleUpperCase("tr")`) — `i`/`İ` and `ı`/`I` differ.

## Design skills (`.claude/skills`)

- **impeccable** — spacing, typography, layout, audits. Usage: `/impeccable polish`, `/impeccable audit`, `/impeccable typeset`, etc.
- **Emil Kowalski** — motion: `emil-design-eng`, `animate`, `improve-animations`, `review-animations`, `find-animation-opportunities`, `animation-vocabulary`, `apple-design`
- **Taste** — real-site inspired aesthetics: `taste-skill`, `gpt-tasteskill`, `minimalist-skill`, `soft-skill`, `brutalist-skill`, `redesign-skill`, `brandkit`, `image-to-code-skill`

## Commands

- `npm run dev` · `npm run build` · `npm run lint` · `npm run format`
