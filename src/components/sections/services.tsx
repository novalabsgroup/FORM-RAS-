"use client";

import {
  BedDouble,
  BriefcaseBusiness,
  CookingPot,
  Sofa,
  type LucideIcon,
} from "lucide-react";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef } from "react";
import { WoodGrain } from "@/components/ui/wood-grain";

type Service = {
  title: string;
  body: string;
  items: string[];
  icon: LucideIcon;
  tone: "oak" | "walnut" | "cream";
  seed: number;
};

// TODO: add a real workshop photo per service (1200x1400) once available
const services: Service[] = [
  {
    title: "Yatak Odası",
    body: "Gardırop, karyola, komodin ve şifonyer. Duvardan duvara gömme dolaplar dahil.",
    items: [
      "Gömme gardırop",
      "Karyola ve başlık",
      "Komodin ve şifonyer",
      "Genç ve çocuk odası",
    ],
    icon: BedDouble,
    tone: "oak",
    seed: 4,
  },
  {
    title: "Mutfak",
    body: "Alt ve üst dolaplar, ada ve kiler. Alanınızın her santimini kullanan düzenler.",
    items: [
      "Alt ve üst dolaplar",
      "Mutfak adası",
      "Kiler dolabı",
      "Banyo dolabı",
    ],
    icon: CookingPot,
    tone: "walnut",
    seed: 11,
  },
  {
    title: "Ofis",
    body: "Çalışma masası, kitaplık ve dosya dolapları. Evdeki çalışma köşesinden kurumsal ofise.",
    items: ["Çalışma masası", "Kitaplık", "Toplantı masası", "Arşiv dolabı"],
    icon: BriefcaseBusiness,
    tone: "cream",
    seed: 19,
  },
  {
    title: "Salon ve Yemek Odası",
    body: "TV ünitesi, yemek masası, vitrin ve konsol. Odanın ölçüsüne ve tarzına göre.",
    items: [
      "TV ünitesi",
      "Yemek masası",
      "Vitrin ve konsol",
      "Vestiyer ve ayakkabılık",
    ],
    icon: Sofa,
    tone: "oak",
    seed: 27,
  },
];

function Card({
  service,
  index,
  total,
  progress,
}: {
  service: Service;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  // Each card shrinks slightly as the next one slides over it
  const scale = useTransform(
    progress,
    [index / total, 1],
    [1, 1 - (total - index - 1) * 0.04],
  );
  const dim = useTransform(
    progress,
    [index / total, 1],
    [0, (total - index - 1) * 0.12],
  );
  const Icon = service.icon;

  return (
    <div className="sticky top-24 flex h-[78svh] items-start md:top-28 md:h-[74vh]">
      <motion.article
        style={{ scale, top: `calc(${index} * 18px)` }}
        className="bg-surface ring-line relative grid h-full w-full origin-top overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(51_36_26/0.35)] ring-1 md:grid-cols-[1.05fr_1fr]"
      >
        <div className="relative h-44 overflow-hidden md:h-full">
          <WoodGrain tone={service.tone} seed={service.seed} />
          <div className="absolute inset-0 grid place-items-center">
            <Icon
              aria-hidden
              strokeWidth={0.75}
              className={
                service.tone === "cream"
                  ? "text-walnut/80 size-24 md:size-44"
                  : "text-cream/85 size-24 md:size-44"
              }
            />
          </div>
        </div>
        <div className="flex flex-col justify-between gap-6 p-7 md:p-12">
          <div>
            <h3 className="font-display text-ink text-3xl font-light tracking-tight md:text-5xl">
              {service.title}
            </h3>
            <p className="text-ink-soft mt-4 max-w-md text-base leading-relaxed md:text-lg">
              {service.body}
            </p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {service.items.map((item) => (
              <li
                key={item}
                className="bg-bg/70 text-ink-soft ring-line rounded-full px-4 py-2 text-sm ring-1"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
        <motion.div
          aria-hidden
          style={{ opacity: dim }}
          className="pointer-events-none absolute inset-0 bg-[#15100c]"
        />
      </motion.article>
    </div>
  );
}

export function Services() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  return (
    <section
      id="hizmetler"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 md:px-10"
    >
      <div className="max-w-2xl pb-12 md:pb-16">
        <h2 className="font-display text-ink text-4xl font-light tracking-tight text-balance md:text-6xl">
          Evin her odası için.
        </h2>
        <p className="text-ink-soft mt-5 max-w-xl text-base leading-relaxed md:text-lg">
          Hazır kalıplar yerine alanınıza tam oturan mobilya. Ölçü alıyor,
          çiziyor ve üretiyoruz.
        </p>
      </div>
      <div ref={ref} className="pb-[8vh]">
        {services.map((service, i) => (
          <Card
            key={service.title}
            service={service}
            index={i}
            total={services.length}
            progress={scrollYProgress}
          />
        ))}
      </div>
    </section>
  );
}
