import { SiteHeader } from "@/components/landing/site-header";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FaultTags } from "@/components/landing/fault-tags";
import { FooterCta } from "@/components/landing/footer-cta";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-paper text-ink">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <FaultTags />
      </main>
      <FooterCta />
    </div>
  );
}
