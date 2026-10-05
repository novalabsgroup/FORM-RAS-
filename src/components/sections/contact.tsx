"use client";

import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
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
    {
      icon: MessageCircle,
      label: "WhatsApp",
      value: site.phone,
      href: `https://wa.me/${site.whatsapp}`,
    },
    { icon: MapPin, label: "Atölye", value: site.address },
    { icon: Clock, label: "Çalışma saatleri", value: site.hours },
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
          <dl className="mt-12 grid gap-7 sm:grid-cols-2">
            {details.map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="flex gap-4">
                <Icon
                  aria-hidden
                  strokeWidth={1.4}
                  className="text-walnut mt-0.5 size-5 shrink-0"
                />
                <div>
                  <dt className="text-ink-soft text-sm">{label}</dt>
                  <dd className="text-ink mt-1">
                    {href ? (
                      <a
                        href={href}
                        className="decoration-line hover:decoration-walnut underline underline-offset-4 transition-colors"
                      >
                        {value}
                      </a>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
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
    </section>
  );
}
