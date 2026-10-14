"use client";

import {
  ArrowUpRight,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const topics = [
  "Yatak odası",
  "Mutfak",
  "Ofis",
  "Salon ve yemek odası",
  "Restorasyon",
  "Tamir",
  "Söküm ve montaj",
  "Diğer",
];

const inputClass =
  "h-12 w-full rounded-[14px] bg-bg px-4 text-ink ring-1 ring-line ring-inset transition-shadow placeholder:text-ink-soft/70 focus:ring-2 focus:ring-walnut focus:outline-none aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#a5432a]";

type Errors = Partial<Record<"name" | "phone", string>>;

export function Contact() {
  const [errors, setErrors] = useState<Errors>({});

  // No backend yet: the form composes a WhatsApp message to the workshop
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const next: Errors = {};
    if (!name) next.name = "Adınızı yazın.";
    if (phone.replace(/\D/g, "").length < 10)
      next.phone = "Geçerli bir telefon numarası yazın.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const message = [
      `Merhaba, ben ${name}.`,
      `Konu: ${data.get("topic")}`,
      `Telefon: ${phone}`,
      String(data.get("message") ?? "").trim(),
    ]
      .filter(Boolean)
      .join("\n");
    window.open(
      `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener",
    );
  }

  const details = [
    { icon: Phone, label: "Telefon", value: site.phone, href: site.phoneHref },
    { icon: Mail, label: "E-posta", value: site.email, href: site.emailHref },
    {
      icon: MapPin,
      label: "Adres",
      lines: site.addressLines,
      href: site.mapDirections,
      external: true,
    },
  ];

  return (
    <section
      id="iletisim"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-28 md:px-10 md:py-40"
    >
      <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <h2 className="font-display text-ink text-5xl leading-[1.02] font-light tracking-tight text-balance md:text-7xl">
            Projenizi konuşalım.
          </h2>
          <p className="text-ink-soft mt-6 max-w-md text-base leading-relaxed md:text-lg">
            Ölçü ve keşif için bize yazın. Size en kısa sürede dönüş yapalım.
          </p>
          {/* Quick actions: call or WhatsApp in one tap */}
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={site.phoneHref}
              className={cn(buttonVariants({ size: "lg" }), "gap-2.5")}
            >
              <Phone aria-hidden className="size-[18px]" />
              Hemen Arayın
            </a>
            <a
              href={site.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "gap-2.5",
              )}
            >
              <MessageCircle aria-hidden className="text-walnut size-[18px]" />
              WhatsApp
            </a>
          </div>

          <ul className="divide-line border-line mt-10 divide-y border-y">
            {details.map(
              ({ icon: Icon, label, value, lines, href, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="group hover:bg-surface/60 -mx-3 flex items-start gap-4 rounded-2xl px-3 py-5 transition-colors"
                  >
                    <span className="bg-surface ring-line grid size-11 shrink-0 place-items-center rounded-full ring-1">
                      <Icon
                        aria-hidden
                        strokeWidth={1.5}
                        className="text-walnut size-[18px]"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-ink-soft block text-xs tracking-[0.18em] uppercase">
                        {label}
                      </span>
                      <span className="text-ink mt-1.5 block text-lg leading-snug break-words">
                        {lines
                          ? lines.map((line) => (
                              <span key={line} className="block">
                                {line}
                              </span>
                            ))
                          : value}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="text-ink-soft group-hover:text-walnut mt-1 size-5 shrink-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </li>
              ),
            )}
          </ul>
        </div>

        <form
          noValidate
          onSubmit={onSubmit}
          className="bg-surface ring-line grid gap-5 rounded-3xl p-6 ring-1 md:p-10"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <label htmlFor="name" className="text-ink text-sm font-medium">
                Adınız
              </label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                className={inputClass}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name && (
                <p
                  id="name-error"
                  className="text-sm text-[#a5432a] dark:text-[#e38b6f]"
                >
                  {errors.name}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <label htmlFor="phone" className="text-ink text-sm font-medium">
                Telefon
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                className={inputClass}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
              {errors.phone && (
                <p
                  id="phone-error"
                  className="text-sm text-[#a5432a] dark:text-[#e38b6f]"
                >
                  {errors.phone}
                </p>
              )}
            </div>
          </div>
          <div className="grid gap-2">
            <label htmlFor="topic" className="text-ink text-sm font-medium">
              Hizmet
            </label>
            <select
              id="topic"
              name="topic"
              className={cn(inputClass, "appearance-none")}
            >
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <label htmlFor="message" className="text-ink text-sm font-medium">
              Mesajınız
            </label>
            <textarea
              id="message"
              name="message"
              rows={5}
              className={cn(inputClass, "h-auto resize-none py-3")}
            />
            <p className="text-ink-soft text-sm">
              Ölçüler veya fotoğraf varsa WhatsApp üzerinden ekleyebilirsiniz.
            </p>
          </div>
          <button
            type="submit"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-2 justify-center sm:justify-self-start",
            )}
          >
            <MessageCircle aria-hidden className="size-5" />
            WhatsApp ile gönder
          </button>
        </form>
      </div>

      <WorkshopMap />
    </section>
  );
}

// Google map in a warm, desaturated frame that matches the palette, with the
// address card and a directions button laid over it.
function WorkshopMap() {
  return (
    <div className="ring-line relative mt-20 overflow-hidden rounded-3xl ring-1 md:mt-28">
      <iframe
        title="Miras Form Mobilya atölye konumu"
        src={site.mapEmbed}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="block h-[440px] w-full border-0 [filter:grayscale(0.55)_sepia(0.28)_contrast(0.95)_brightness(1.02)] md:h-[520px] dark:[filter:grayscale(0.6)_sepia(0.3)_brightness(0.82)_contrast(1.05)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgb(51_36_26/0.25)]"
      />
      <div className="bg-bg/92 ring-line absolute inset-x-4 bottom-4 rounded-3xl p-6 shadow-[0_24px_60px_-24px_rgb(51_36_26/0.45)] ring-1 backdrop-blur-md md:inset-x-auto md:bottom-8 md:left-8 md:w-[380px] md:p-8">
        <p className="font-display text-ink text-2xl font-light tracking-tight">
          Atölyemiz
        </p>
        <address className="text-ink-soft mt-3 leading-relaxed not-italic">
          {site.addressLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
        <div className="mt-6 flex flex-wrap gap-2">
          <a
            href={site.mapDirections}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants(), "gap-2")}
          >
            <Navigation aria-hidden className="size-4" />
            Yol Tarifi Al
          </a>
          <a
            href={site.phoneHref}
            className={cn(buttonVariants({ variant: "ghost" }), "gap-2")}
          >
            <Phone aria-hidden className="size-4" />
            Ara
          </a>
        </div>
      </div>
    </div>
  );
}
