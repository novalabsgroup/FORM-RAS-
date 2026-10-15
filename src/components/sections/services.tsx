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
import Image from "next/image";
import { useRef, useState, type RefObject } from "react";
import { FrameSequence } from "@/components/hero/frame-sequence";
import { WoodGrain } from "@/components/ui/wood-grain";
import { cn } from "@/lib/utils";

type Service = {
  title: string;
  body: string;
  items: string[];
  icon: LucideIcon;
  tone: "oak" | "walnut" | "cream";
  seed: number;
  /** Rendered or photographed room; the wood panel and icon are the fallback */
  image?: { src: string; alt: string };
  /** Pre-rendered camera move scrubbed by scroll while the card is on screen */
  sequence?: { src: string; count: number };
};

// TODO: add a real photo or render for the remaining services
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
    // Client's Blender scene: render/bedroom+2.blend via render/render_user_scene.py
    image: {
      src: "/images/services/yatak-odasi.webp",
      alt: "Kadife kapitone başlıklı karyola, mermer ışıklı duvar paneli ve komodinlerle yatak odası tasarımı",
    },
    // Orbit around the bed: render/user_orbit.py --frames 90
    sequence: { src: "/frames/yatak-odasi", count: 90 },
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
    // Client's kitchen (kitchen003.blend) staged and filmed by render/user_kitchen.py
    image: {
      src: "/images/services/mutfak.webp",
      alt: "Siyah mermer tezgah arası, cam vitrin dolap, silindir davlumbaz ve çıtalı boy dolaplarıyla modern mutfak",
    },
    sequence: { src: "/frames/mutfak", count: 90 },
  },
  {
    title: "Ofis",
    body: "Çalışma masası, kitaplık ve dosya dolapları. Evdeki çalışma köşesinden kurumsal ofise.",
    items: ["Çalışma masası", "Kitaplık", "Toplantı masası", "Arşiv dolabı"],
    icon: BriefcaseBusiness,
    tone: "cream",
    seed: 19,
    // Designed and filmed by render/ofis.py
    image: {
      src: "/images/services/ofis.webp",
      alt: "Ceviz kitaplık duvarı, traverten ayaklı ceviz çalışma masası ve deri yönetici koltuğuyla ev ofisi",
    },
    sequence: { src: "/frames/ofis", count: 90 },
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
    // Designed and filmed by render/salon.py
    image: {
      src: "/images/services/salon.webp",
      alt: "Traverten TV duvarı, oluklu ceviz konsol ve bukle kanepeden ceviz yemek masasına uzanan salon",
    },
    sequence: { src: "/frames/salon", count: 90 },
  },
];

function Card({
  service,
  index,
  total,
  progress,
  container,
}: {
  service: Service;
  index: number;
  total: number;
  progress: MotionValue<number>;
  container: RefObject<HTMLDivElement | null>;
}) {
  const [sequenceReady, setSequenceReady] = useState(false);
  // The card stays pinned while the scroll runs through its hold spacer: the camera move plays
  // from start to finish there, and the next card only starts rising once it has ended.
  const hold = useRef<HTMLDivElement>(null);
  const { scrollYProgress: orbit } = useScroll({
    target: hold,
    offset: ["start end", "end end"],
  });
  // Once the next card starts rising, this one shrinks and dims under the rest of the stack.
  // Progress (0..1 over the pinned stack) at which that happens, from the hold's layout.
  const covered = (v: number) => {
    const el = hold.current;
    const H = container.current?.offsetHeight ?? 0;
    const vh = typeof window === "undefined" ? 0 : window.innerHeight;
    if (!el || H <= vh) return 0;
    const start = (el.offsetTop + el.offsetHeight - vh) / (H - vh);
    return start >= 1 ? 0 : Math.min(1, Math.max(0, (v - start) / (1 - start)));
  };
  const behind = total - index - 1;
  const scale = useTransform(progress, (v) => 1 - covered(v) * behind * 0.04);
  const dim = useTransform(progress, (v) => covered(v) * behind * 0.12);
  const Icon = service.icon;

  return (
    <>
      <div className="sticky top-24 flex h-[78svh] items-start md:top-28 md:h-[74vh]">
        <motion.article
          style={{ scale, top: `calc(${index} * 18px)` }}
          className="bg-surface ring-line relative grid h-full w-full origin-top overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(51_36_26/0.35)] ring-1 md:grid-cols-[1.05fr_1fr]"
        >
          <div
            className={cn(
              "group relative overflow-hidden md:h-full",
              service.image ? "h-64 sm:h-80" : "h-44",
            )}
          >
            {service.image ? (
              // Settles from a slight zoom as the card comes into view, then breathes on hover
              <motion.div
                className="absolute inset-0"
                initial={{ scale: 1.12 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
              >
                <Image
                  src={service.image.src}
                  alt={service.image.alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="ease-out-expo object-cover transition-transform duration-[1.6s] group-hover:scale-[1.04]"
                />
                {service.sequence && (
                  <div
                    className={cn(
                      "ease-out-expo absolute inset-0 transition-[opacity,transform] duration-[1.6s] group-hover:scale-[1.04]",
                      sequenceReady ? "opacity-100" : "opacity-0",
                    )}
                  >
                    <FrameSequence
                      src={service.sequence.src}
                      // 640 px copies of the frames (public/frames/<name>-m) for phones
                      mobileSrc={`${service.sequence.src}-m`}
                      count={service.sequence.count}
                      progress={orbit}
                      lazy
                      onReady={() => setSequenceReady(true)}
                    />
                  </div>
                )}
              </motion.div>
            ) : (
              <>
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
              </>
            )}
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
      <div ref={hold} aria-hidden className="h-[80svh] md:h-[100vh]" />
    </>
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
      <div ref={ref} className="relative">
        {services.map((service, i) => (
          <Card
            key={service.title}
            service={service}
            index={i}
            total={services.length}
            progress={scrollYProgress}
            container={ref}
          />
        ))}
      </div>
    </section>
  );
}
