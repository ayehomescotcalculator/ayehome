import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { SiteLayout } from "@/components/SiteLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  MapPin,
  PoundSterling,
} from "lucide-react";

const Home = () => {
  return (
    <SiteLayout
      title="What's the maximum you can pay for a house? – AyeHome"
      description="Find the maximum you can actually pay for a Scottish home — built on real lending rules, live LBTT, and true overbid cash. No signup, no credit-score impact."

    >
      <Helmet>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "Is AyeHome free to use?", acceptedAnswer: { "@type": "Answer", text: "Yes, completely. No signup wall, no premium tier, no per-check charge." } },
            { "@type": "Question", name: "How accurate are the numbers?", acceptedAnswer: { "@type": "Answer", text: "Built on real broker lending criteria: 4.5x income, FCA-style stress test, 95% LTV cap, and live LBTT bands from Revenue Scotland." } },
            { "@type": "Question", name: "Why does it ask about overbidding?", acceptedAnswer: { "@type": "Answer", text: "In most of urban Scotland, properties sell for 5–25% above the Home Report value. Lenders only mortgage up to the Home Report figure — anything above that comes from your cash." } },
            { "@type": "Question", name: "Will this affect my credit score?", acceptedAnswer: { "@type": "Answer", text: "No. AyeHome runs in your browser. No credit check, no soft search, no impact on your file." } },
            { "@type": "Question", name: "Does it cover the whole of Scotland?", acceptedAnswer: { "@type": "Answer", text: "Yes. Every Scottish council area with regional overbid defaults based on recent ESPC and Registers of Scotland data." } },
          ],
        })}</script>
      </Helmet>

      {/* HERO — realistic-buying framing */}
      <section className="bg-gradient-to-b from-card to-background border-b border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 text-center">
          <h1 className="font-heading text-[2rem] leading-tight sm:text-5xl md:text-6xl font-bold text-foreground mb-4 sm:mb-6 tracking-tight">
            Find out what you can really buy in Scotland
          </h1>
          <p className="text-foreground/80 text-base sm:text-xl max-w-xl mx-auto mb-6 sm:mb-8">
            Most mortgage calculators tell you what a bank will lend. AyeHome tells you what that can actually buy — once Home Reports, overbids and buying costs are taken into account.
          </p>
          <Button asChild size="lg" className="text-base h-12 px-8 w-full sm:w-auto">
            <Link to="/calculator">
              Find my budget <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <ul className="text-xs sm:text-sm text-foreground/70 mt-6 flex flex-wrap gap-x-5 gap-y-1 justify-center">
            <li>✓ No credit check</li>
            <li>✓ Takes around 2 minutes</li>
            <li>✓ Built for the Scottish market</li>
          </ul>
        </div>
      </section>

      {/* HOW IT WORKS — matches the new dual-mode funnel */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-8 text-center">
          How it works
        </h2>
        <div className="grid sm:grid-cols-3 gap-4 sm:gap-6">
          {[
            { n: "1", title: "Tell us about you", body: "Income, deposit, debts. Takes about a minute." },
            { n: "2", title: "Tell us the property", body: "Paste the Home Report or Offers Over price." },
            { n: "3", title: "Get the verdict", body: "What to offer, monthly cost, cash left over, and your next step." },
          ].map((s) => (
            <Card key={s.n} className="border-border">
              <CardContent className="p-5 sm:p-6">
                <div className="text-primary font-mono text-sm font-semibold mb-2">STEP {s.n}</div>
                <h3 className="font-heading text-lg font-semibold text-foreground mb-1">{s.title}</h3>
                <p className="text-foreground/80 text-sm sm:text-base">{s.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="text-center mt-8">
          <Button asChild size="lg" className="text-base h-12 px-8 w-full sm:w-auto">
            <Link to="/calculator">Find my budget <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="bg-card border-y border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { icon: ShieldCheck, label: "Scottish lending rules" },
            { icon: PoundSterling, label: "Live LBTT bands" },
            { icon: CheckCircle2, label: "No credit-score impact" },
            { icon: MapPin, label: "Built for Scotland" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <Icon className="h-6 w-6 text-primary" />
              <span className="text-sm sm:text-base font-medium text-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* WHY AYEHOME — three short bullets, no essay */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-6">
          Why AyeHome, not a generic calculator?
        </h2>
        <ul className="space-y-3">
          {[
            "Scottish lending rules end to end — not English maximums dressed up for Scotland.",
            "Real overbid cash modelled in, so the figure you see is what you can actually offer at closing date.",
            "No credit-score impact and no signup — see your verdict, then decide if you want a broker.",
          ].map((b) => (
            <li key={b} className="flex gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <span className="text-foreground leading-relaxed">{b}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="bg-card border-y border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-6 sm:mb-8 flex items-center gap-3">
            <HelpCircle className="h-6 w-6 sm:h-7 sm:w-7 text-primary" /> Common questions
          </h2>

          <div className="space-y-4">
            {[
              { q: "Is it really free?", a: "Yes. No signup wall, no premium tier. We may earn a small referral fee if you choose to speak to a regulated mortgage broker through us — that never affects the numbers you see." },
              { q: "How accurate is it?", a: "Built on the same affordability rules a high-street lender would use: 4.5x income, FCA-style stress test, 95% LTV cap, and live LBTT bands from Revenue Scotland. Your final mortgage offer will still depend on the lender's view of your credit and employment." },
              { q: "Why does it ask about overbidding?", a: "In most of urban Scotland, properties sell well above the Home Report value at a closing date. Lenders only mortgage up to the Home Report figure — anything above comes from your cash. Ignore overbid cash and your 'budget' is a fairy tale." },
              { q: "Will it affect my credit score?", a: "No. There's no credit check and no soft search. Everything runs in your browser." },
              { q: "Does it work for the whole of Scotland?", a: "Yes — every council area, with regional overbid defaults based on recent ESPC and Registers of Scotland data." },
            ].map((item) => (
              <details key={item.q} className="group border border-border rounded-lg bg-background">
                <summary className="cursor-pointer list-none p-4 sm:p-5 flex items-center justify-between gap-3">
                  <span className="font-heading text-base sm:text-lg font-semibold text-foreground">{item.q}</span>
                  <span className="text-primary transition-transform group-open:rotate-45 text-2xl leading-none flex-shrink-0">+</span>
                </summary>
                <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-foreground/80 leading-relaxed">
                  {item.a}
                </div>
              </details>
            ))}
          </div>

          <p className="text-sm text-foreground/70 mt-8 text-center">
            Looking for more detail? Read the <Link to="/guides" className="text-primary hover:underline">buyer guides</Link>.
          </p>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-primary/5 border-t border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-3 sm:mb-4">
            Find out what you can really buy.
          </h2>
          <p className="text-foreground/80 text-base sm:text-lg mb-6">
            Your realistic Scottish buying budget — search range, monthly cost, and cash needed at closing.
          </p>
          <Button asChild size="lg" className="text-base h-12 px-8 w-full sm:w-auto">
            <Link to="/calculator">
              Find my budget <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>

        </div>
      </section>
    </SiteLayout>
  );
};

export default Home;
