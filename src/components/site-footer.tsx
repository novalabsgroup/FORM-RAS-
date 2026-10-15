import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { nav, site } from "@/lib/site";

const contact = [
  { icon: Phone, label: site.phone, href: site.phoneHref },
  {
    icon: MessageCircle,
    label: "WhatsApp",
    href: site.whatsappHref,
    external: true,
  },
  { icon: Mail, label: site.email, href: site.emailHref },
];

export function SiteFooter() {
  return (
    <footer className="bg-surface overflow-hidden">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 pt-14 md:grid-cols-[1.2fr_1fr_1.3fr] md:gap-12 md:px-10 md:pt-20">
        <div className="flex flex-col items-start gap-6">
          <Wordmark className="text-[56px] md:text-[64px]" sizes="240px" />
          <p className="font-display text-ink-soft text-xs tracking-[0.2em] md:text-sm">
            TASARIM · ÜRETİM · RESTORASYON
          </p>
        </div>

        <nav
          aria-label="Alt menü"
          className="border-line flex flex-wrap gap-x-5 gap-y-3 border-t pt-8 md:flex-col md:border-0 md:pt-0"
        >
          <p className="text-ink-soft w-full text-xs tracking-[0.18em] uppercase">
            Menü
          </p>
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-ink hover:text-walnut w-fit transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="border-line flex flex-col gap-3 border-t pt-8 md:border-0 md:pt-0">
          <p className="text-ink-soft text-xs tracking-[0.18em] uppercase">
            İletişim
          </p>
          {contact.map(({ icon: Icon, label, href, external }) => (
            <a
              key={href}
              href={href}
              {...(external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="text-ink hover:text-walnut flex w-fit items-center gap-3 transition-colors"
            >
              <Icon
                aria-hidden
                strokeWidth={1.5}
                className="text-walnut size-4"
              />
              {label}
            </a>
          ))}
          <a
            href={site.mapDirections}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink-soft hover:text-ink flex w-fit items-start gap-3 leading-relaxed transition-colors"
          >
            <MapPin
              aria-hidden
              strokeWidth={1.5}
              className="text-walnut mt-1 size-4 shrink-0"
            />
            <address className="not-italic">
              {site.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          </a>
        </div>
      </div>

      <p
        aria-hidden
        className="font-display text-walnut/15 mt-12 text-center text-[24vw] leading-[0.8] font-extralight tracking-[0.12em] select-none"
      >
        MIRΛS
      </p>

      <div className="border-line text-ink-soft mx-auto flex max-w-7xl flex-col gap-2 border-t px-5 py-6 text-sm md:flex-row md:items-center md:justify-between md:px-10">
        <p>
          © {new Date().getFullYear()} {site.name}. Tüm hakları saklıdır.
        </p>
        <p className="text-ink-soft/80 text-xs md:max-w-[52ch] md:text-right">
          {site.company}
        </p>
      </div>
    </footer>
  );
}
