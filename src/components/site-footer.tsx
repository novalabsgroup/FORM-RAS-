import { Wordmark } from "@/components/brand/wordmark";
import { nav, site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="bg-surface overflow-hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 pt-16 md:flex-row md:items-start md:justify-between md:px-10">
        <div className="flex flex-col items-start gap-4">
          <Wordmark />
          <p className="font-display text-ink-soft text-sm tracking-[0.2em]">
            TASARIM · ÜRETİM · RESTORASYON
          </p>
        </div>
        <nav aria-label="Alt menü" className="flex flex-wrap gap-x-8 gap-y-3">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-ink-soft hover:text-ink transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
      <p
        aria-hidden
        className="font-display text-walnut/15 mt-10 text-center text-[24vw] leading-[0.8] font-extralight tracking-[0.12em] select-none"
      >
        MIRΛS
      </p>
      <div className="border-line text-ink-soft mx-auto flex max-w-7xl flex-col gap-2 border-t px-5 py-6 text-sm sm:flex-row sm:justify-between md:px-10">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <a href={site.phoneHref} className="hover:text-ink">
          {site.phone}
        </a>
      </div>
    </footer>
  );
}
