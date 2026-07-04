import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { SiteLayout } from "@/components/SiteLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CurrencyInput } from "@/components/CurrencyInput";
import { calculateLBTT, formatCurrency } from "@/lib/mortgage";
import { ArrowRight, Calculator as CalcIcon } from "lucide-react";

interface LbttCalculatorPageProps {
  /** "lbtt" uses LBTT-first framing; "stamp-duty" leads with Stamp Duty in Scotland framing. */
  framing?: "lbtt" | "stamp-duty";
}

// ADS (Additional Dwelling Supplement) is 8% of full price as of Dec 2024.
const ADS_RATE = 0.08;

function calculateADS(price: number): number {
  if (price < 40000) return 0;
  return Math.round(price * ADS_RATE);
}

const BANDS_STD = [
  { range: "Up to £145,000", rate: "0%" },
  { range: "£145,001 – £250,000", rate: "2%" },
  { range: "£250,001 – £325,000", rate: "5%" },
  { range: "£325,001 – £750,000", rate: "10%" },
  { range: "Over £750,000", rate: "12%" },
];

const BANDS_FTB = [
  { range: "Up to £175,000", rate: "0%" },
  { range: "£175,001 – £250,000", rate: "2%" },
  { range: "£250,001 – £325,000", rate: "5%" },
  { range: "£325,001 – £750,000", rate: "10%" },
  { range: "Over £750,000", rate: "12%" },
];

const WORKED_EXAMPLES = [
  { price: 200000, ftb: true, label: "FTB at £200,000" },
  { price: 280000, ftb: false, label: "Standard at £280,000" },
  { price: 500000, ftb: false, label: "Standard at £500,000" },
];

export default function LbttCalculator({ framing = "lbtt" }: LbttCalculatorPageProps) {
  const [price, setPrice] = useState(250000);
  const [isFtb, setIsFtb] = useState(true);
  const [isAds, setIsAds] = useState(false);

  const baseLbtt = useMemo(() => calculateLBTT(price, isFtb), [price, isFtb]);
  const ads = useMemo(() => (isAds ? calculateADS(price) : 0), [price, isAds]);
  const total = baseLbtt + ads;

  const meta = framing === "stamp-duty"
    ? {
        title: "Stamp Duty Calculator Scotland 2026 — LBTT | AyeHome",
        description:
          "Calculate the Scottish equivalent of stamp duty (LBTT) on any property purchase. Includes first-time buyer relief and ADS for second homes.",
        canonical: "https://ayehome.app/stamp-duty-calculator-scotland",
        h1: "Stamp Duty Calculator — Scotland",
        intro:
          "In Scotland, what most people call \"stamp duty\" is officially Land and Buildings Transaction Tax (LBTT). It replaced UK Stamp Duty Land Tax in 2015 and uses different bands and rates. Use the calculator below to work out exactly what you'll pay.",
      }
    : {
        title: "LBTT Calculator Scotland 2026 — Land & Buildings Transaction Tax | AyeHome",
        description:
          "Free LBTT calculator for Scotland. Work out your Land and Buildings Transaction Tax bill with first-time buyer relief and the Additional Dwelling Supplement (ADS).",
        canonical: "https://ayehome.app/lbtt-calculator",
        h1: "LBTT Calculator — Scotland",
        intro:
          "Land and Buildings Transaction Tax (LBTT) is the Scottish equivalent of Stamp Duty. It's a progressive tax — each slice of the price is taxed at its own rate. Enter a property price below to see exactly what you'd owe Revenue Scotland.",
      };

  const faqs = [
    {
      q: "What is LBTT?",
      a: "LBTT (Land and Buildings Transaction Tax) is the tax you pay to Revenue Scotland when you buy a residential property in Scotland. It replaced UK Stamp Duty Land Tax in April 2015 and uses different bands.",
    },
    {
      q: "Do first-time buyers pay LBTT in Scotland?",
      a: "First-time buyers benefit from relief that raises the 0% threshold from £145,000 to £175,000, saving up to £600. Above £175,000 the standard bands apply.",
    },
    {
      q: "What is ADS?",
      a: "The Additional Dwelling Supplement is an extra 8% (as of December 2024) charged on the whole purchase price if you already own another residential property anywhere in the world on the day you complete.",
    },
    {
      q: "Can I reclaim ADS?",
      a: "Yes — if you're buying a new main home but haven't sold your old one yet, you pay ADS upfront and can reclaim it from Revenue Scotland if you sell the old property within 36 months.",
    },
  ];

  return (
    <SiteLayout title={meta.title} description={meta.description} canonical={meta.canonical}>
      <Helmet>
        <link rel="canonical" href={meta.canonical} />
        <meta property="og:url" content={meta.canonical} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: meta.h1,
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          url: meta.canonical,
          offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        })}</script>
      </Helmet>

      {/* HERO + CALCULATOR */}
      <section className="bg-gradient-to-b from-card to-background border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="text-center mb-10">
            <CalcIcon className="h-9 w-9 text-primary mx-auto mb-4" />
            <h1 className="font-heading text-3xl sm:text-5xl font-bold text-foreground mb-4 tracking-tight">
              {meta.h1}
            </h1>
            <p className="text-foreground/80 text-lg max-w-2xl mx-auto">{meta.intro}</p>
          </div>

          <Card className="border-border shadow-sm">
            <CardContent className="p-6 sm:p-8 space-y-6">
              <div>
                <CurrencyInput
                  id="price"
                  label="Property price"
                  value={price}
                  onChange={setPrice}
                  placeholder="250000"
                />
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <Checkbox checked={isFtb} onCheckedChange={(c) => setIsFtb(c === true)} />
                  <span className="text-sm text-foreground">
                    I'm a <strong>first-time buyer</strong> (never owned a home anywhere)
                  </span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <Checkbox checked={isAds} onCheckedChange={(c) => setIsAds(c === true)} />
                  <span className="text-sm text-foreground">
                    I already own <strong>another property</strong> (adds 8% ADS)
                  </span>
                </label>
              </div>

              <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-foreground/70">LBTT on {formatCurrency(price)}</span>
                  <span className="font-heading text-lg font-semibold text-foreground">{formatCurrency(baseLbtt)}</span>
                </div>
                {isAds && (
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-foreground/70">ADS (8% of price)</span>
                    <span className="font-heading text-lg font-semibold text-foreground">{formatCurrency(ads)}</span>
                  </div>
                )}
                <div className="border-t border-primary/20 pt-2 mt-2 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-foreground">Total tax due</span>
                  <span className="font-heading text-3xl font-bold text-primary">{formatCurrency(total)}</span>
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  Paid in cash by your solicitor at completion. Not covered by your mortgage.
                </p>
              </div>

              <Button asChild size="lg" className="w-full h-12">
                <Link to="/calculator">
                  See what you can actually afford <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* BANDS */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-6">
          LBTT bands (2025/26)
        </h2>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-border">
            <CardContent className="p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Standard rates</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 font-medium text-foreground/70">Price band</th>
                    <th className="text-right py-2 font-medium text-foreground/70">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {BANDS_STD.map((b) => (
                    <tr key={b.range} className="border-b border-border/50">
                      <td className="py-2 text-foreground">{b.range}</td>
                      <td className="py-2 text-right font-semibold text-foreground">{b.rate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-4">First-time buyer relief</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 font-medium text-foreground/70">Price band</th>
                    <th className="text-right py-2 font-medium text-foreground/70">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {BANDS_FTB.map((b) => (
                    <tr key={b.range} className="border-b border-border/50">
                      <td className="py-2 text-foreground">{b.range}</td>
                      <td className="py-2 text-right font-semibold text-foreground">{b.rate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-muted-foreground mt-3">
                Saves up to £600 vs the standard bands. Available on properties of any price.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* WORKED EXAMPLES */}
      <section className="bg-card border-y border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-6">Worked examples</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {WORKED_EXAMPLES.map((ex) => {
              const t = calculateLBTT(ex.price, ex.ftb);
              return (
                <Card key={ex.label} className="border-border">
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">{ex.label}</p>
                    <p className="font-heading text-3xl font-bold text-foreground mt-2">{formatCurrency(t)}</p>
                    <p className="text-xs text-foreground/70 mt-1">
                      {ex.ftb ? "First-time buyer relief applied" : "Standard residential rates"}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* EXPLAINERS */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-4">
            First-time buyer relief
          </h2>
          <p className="text-foreground/80 leading-relaxed">
            If you've never owned a home anywhere in the world, your 0% threshold rises from £145,000 to
            <strong> £175,000</strong> — a saving of up to £600. The relief applies on the first £175k slice only;
            everything above is taxed at standard rates. There's no upper price limit on the relief itself.
          </p>
        </div>

        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-4">
            Additional Dwelling Supplement (ADS)
          </h2>
          <p className="text-foreground/80 leading-relaxed">
            If, on the day you complete, you own any other residential property anywhere in the world,
            you pay an extra <strong>8% ADS</strong> on top of the standard LBTT — and it applies to the
            <em> whole</em> purchase price, not just the slice above £40,000. If you're buying a new main
            home but haven't sold your old one yet, you can reclaim ADS from Revenue Scotland by selling
            within 36 months.
          </p>
        </div>

        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-4">
            Why this matters for your real budget
          </h2>
          <p className="text-foreground/80 leading-relaxed">
            LBTT is a <strong>cash cost</strong> — it doesn't get added to your mortgage. So if your
            maximum mortgage is £200,000 and your deposit is £30,000, you can't simply buy a £230,000
            house: you also need to cover LBTT, legal fees, and (in Scotland) any overbid above the
            Home Report value. The full <Link to="/calculator" className="text-primary font-medium underline">AyeHome affordability calculator</Link> works
            backwards from your total cash position to find the exact maximum offer you can make.
          </p>
        </div>
      </section>

      {/* RELATED LINKS */}
      <section className="bg-primary/5 border-t border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center">
          <h2 className="font-heading text-2xl font-bold text-foreground mb-4">Keep reading</h2>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button asChild variant="outline">
              <Link to="/guides/lbtt-explained">LBTT explained in depth</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/guides/first-time-buyer-scotland">First-time buyer guide</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/guides/home-movers-scotland">Moving home in Scotland</Link>
            </Button>
            {framing === "stamp-duty" ? (
              <Button asChild variant="outline">
                <Link to="/lbtt-calculator">LBTT calculator</Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/stamp-duty-calculator-scotland">Stamp duty in Scotland</Link>
              </Button>
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
