import { cn } from "@/lib/utils";

const rows = [
  [
    "Gardırop",
    "Mutfak dolabı",
    "TV ünitesi",
    "Kitaplık",
    "Karyola",
    "Vestiyer",
    "Yemek masası",
  ],
  [
    "Çalışma masası",
    "Komodin",
    "Vitrin",
    "Banyo dolabı",
    "Konsol",
    "Ayakkabılık",
    "Şifonyer",
  ],
];

export function Marquee() {
  return (
    <section
      aria-label="Ürettiğimiz mobilyalar"
      className="border-line overflow-hidden border-y py-10 md:py-14"
    >
      {rows.map((row, r) => (
        <div
          key={r}
          className="flex w-max"
          style={{ ["--marquee-duration" as string]: `${48 + r * 8}s` }}
        >
          <div
            className="marquee-track flex shrink-0"
            data-reverse={r % 2 ? "" : undefined}
          >
            {[...row, ...row].map((item, i) => (
              <span
                key={i}
                aria-hidden={i >= row.length}
                className={cn(
                  "font-display px-6 text-4xl font-extralight tracking-tight whitespace-nowrap md:px-10 md:text-7xl",
                  i % 2 ? "text-walnut" : "text-ink",
                )}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
