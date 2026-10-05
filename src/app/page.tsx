import { Hero } from "@/components/hero/hero";
import { Contact } from "@/components/sections/contact";
import { Manifesto } from "@/components/sections/manifesto";
import { Marquee } from "@/components/sections/marquee";
import { Process } from "@/components/sections/process";
import { Restoration } from "@/components/sections/restoration";
import { Services } from "@/components/sections/services";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Manifesto />
        <Services />
        <Process />
        <Restoration />
        <Marquee />
        <Contact />
      </main>
      <SiteFooter />
    </>
  );
}
