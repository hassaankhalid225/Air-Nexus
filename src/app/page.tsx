import { SiteHeader } from "@/components/landing/site-header";
import { BuildStory } from "@/components/landing/build-story";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LedgerSection } from "@/components/landing/ledger-section";
import { FaultTags } from "@/components/landing/fault-tags";
import { FooterCta } from "@/components/landing/footer-cta";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-paper text-ink">
      <SiteHeader />
      <main className="flex-1">
        <BuildStory />
        <HowItWorks />
        <LedgerSection />
        <FaultTags />
      </main>
      <FooterCta />
    </div>
  );
}
