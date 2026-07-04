import { Link } from "react-router-dom";
import { SiteLayout } from "@/components/SiteLayout";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";

export const GUIDES = [
  {
    slug: "lbtt-explained",
    title: "LBTT explained: how Scotland's stamp duty actually works",
    blurb:
      "Land and Buildings Transaction Tax bands, first-time buyer relief, the additional dwelling supplement, and how to calculate your bill.",
    category: "Tax & fees",
  },
  {
    slug: "first-time-buyer-scotland",
    title: "Complete guide to buying your first home in Scotland",
    blurb:
      "Deposits, LBTT relief, the offers-over system, missives, and the exact order of operations — from saving to keys.",
    category: "First-time buyers",
  },
  {
    slug: "home-movers-scotland",
    title: "Moving home in Scotland: equity, ADS, and the timing problem",
    blurb:
      "How to use your existing equity, avoid the additional dwelling supplement, and bridge the gap between selling and buying.",
    category: "Home movers",
  },
  {
    slug: "joint-mortgage-scotland",
    title: "Joint mortgages in Scotland: how lenders really assess two incomes",
    blurb:
      "The 4.49x joint income multiple, what counts as joint debt, and the smart way to structure a joint application.",
    category: "Joint applicants",
  },
  {
    slug: "overbidding-scotland",
    title: "Overbidding in Scotland: how much above the Home Report should you offer?",
    blurb:
      "Why properties go above asking, region-by-region overbid data, and the cash you'll need on top of your mortgage.",
    category: "Bidding",
  },
  {
    slug: "home-report-explained",
    title: "The Home Report: what it is, what it isn't, and why it matters for your mortgage",
    blurb:
      "Single Survey, Property Questionnaire, Energy Report — and why your lender only mortgages up to the surveyor's valuation.",
    category: "Home Report",
  },
  {
    slug: "mortgage-affordability-mistakes",
    title: "Common mortgage affordability mistakes Scottish buyers make",
    blurb:
      "Forgetting LBTT, ignoring overbid cash, miscounting deposit, underestimating moving costs — and how to avoid each one.",
    category: "Pitfalls",
  },
  {
    slug: "mortgage-broker-vs-direct",
    title: "Should you use a mortgage broker or go direct to the bank?",
    blurb:
      "Whole-of-market access, fees, paperwork, and when going direct actually makes sense.",
    category: "Brokers",
  },
  {
    slug: "deposit-strategies-scotland",
    title: "Deposit strategies for Scottish buyers: how much do you really need?",
    blurb:
      "5%, 10%, 25% deposit trade-offs, the LISA boost, gifted deposits, and shared equity schemes still available in Scotland.",
    category: "Deposits",
  },
  {
    slug: "best-time-to-buy-scotland",
    title: "Best time of year to buy a home in Scotland",
    blurb:
      "Seasonal patterns in the Scottish market, when overbid pressure eases, and how to time your search vs. your DIP.",
    category: "Strategy",
  },
];

const Guides = () => (
  <SiteLayout
    title="Scottish Mortgage & Property Buyer Guides – AyeHome"
    description="In-depth guides for buyers in Scotland: LBTT, overbidding, Home Reports, joint mortgages, deposit strategies, and more. Written by people who've actually done it."
  >
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="font-heading text-4xl sm:text-5xl font-bold text-foreground mb-4">
        Scottish buyer guides
      </h1>
      <p className="text-foreground text-lg max-w-2xl mb-10 leading-relaxed">
        Practical, no-nonsense guides for anyone buying property in Scotland. No filler, no
        regurgitated MoneyHelper copy — just the things you actually need to know to make a smart
        offer and not get burnt.
      </p>

      <div className="grid md:grid-cols-2 gap-5">
        {GUIDES.map((g) => (
          <Link key={g.slug} to={`/guides/${g.slug}`}>
            <Card className="h-full hover:border-primary/40 transition-colors cursor-pointer">
              <CardContent className="p-6">
                <div className="text-xs uppercase tracking-wider text-primary font-semibold mb-2">
                  {g.category}
                </div>
                <h2 className="font-heading text-xl font-semibold text-foreground mb-2 leading-tight">
                  {g.title}
                </h2>
                <p className="text-foreground/80 leading-relaxed mb-3">{g.blurb}</p>
                <span className="text-sm text-primary font-medium inline-flex items-center">
                  Read guide <ArrowRight className="ml-1 h-3 w-3" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  </SiteLayout>
);

export default Guides;
