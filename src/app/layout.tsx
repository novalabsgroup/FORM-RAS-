import type { Metadata } from "next";
import { Geist, Jost } from "next/font/google";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import "./globals.css";

// latin-ext covers Turkish characters (ğ, ş, ı, İ, ç, ö, ü)
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

// Geometric face close to the logo's MIRΛS lettering
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Miras Form Mobilya | Tasarım, Üretim, Restorasyon",
  description:
    "Yatak odası, mutfak, ofis ve tüm ev mobilyalarını ölçünüze göre tasarlıyor, kendi atölyemizde üretiyor ve monte ediyoruz. Tamir, restorasyon, söküm ve montaj hizmetleri.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${jost.variable} h-full antialiased`}
    >
      {/* Browser extensions (e.g. ColorZilla) add attributes to body before hydration */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <SmoothScroll>{children}</SmoothScroll>
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
