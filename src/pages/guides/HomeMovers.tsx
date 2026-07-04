import { GuideLayout } from "@/components/GuideLayout";

export default function GuideHomeMovers() {
  return (
    <GuideLayout
      title="Moving home in Scotland: equity, ADS, and the timing problem"
      description="A guide for Scottish home movers — using existing equity, avoiding the additional dwelling supplement, and bridging the gap between selling and buying."
      intro="Moving home is more complicated than buying for the first time. You've got equity to roll forward, ADS to dodge, and the eternal Scottish problem: do you sell first or buy first? Here's how to think about all of it."
      related={[
        { to: "/guides/lbtt-explained", label: "LBTT explained" },
        { to: "/guides/overbidding-scotland", label: "Overbidding in Scotland" },
        { to: "/guides/mortgage-affordability-mistakes", label: "Common mistakes" },
        { to: "/guides/best-time-to-buy-scotland", label: "Best time to buy" },
      ]}
    >
      <h2>Working out your equity</h2>
      <p>
        Equity is the value of your current home minus your remaining mortgage balance. Get a
        realistic valuation — Home Report quality, not Zoopla quality. ESPC offers a paid valuation
        service, or any local estate agent will give you a free market appraisal. From the valuation,
        subtract:
      </p>
      <ul>
        <li>Outstanding mortgage balance (request a redemption statement from your lender).</li>
        <li>Estate agent fees (typically 0.5%–1.5% plus VAT, or fixed-fee online).</li>
        <li>Solicitor fees for the sale (usually £700–£1,500).</li>
        <li>Any early repayment charge on your current mortgage (check your offer document).</li>
      </ul>
      <p>
        What's left is the cash you'll have for the next purchase. Add it to any savings to get your
        true deposit power.
      </p>

      <h2>The ADS trap</h2>
      <p>
        The biggest gotcha for movers is the Additional Dwelling Supplement. If you complete on the
        new property before the old one is sold, you own two homes on completion day — and you owe
        8% ADS on the entire purchase price. On a £300k purchase that's an unexpected £24,000.
      </p>
      <p>
        The good news: you can <strong>reclaim ADS</strong> if you sell your previous main residence
        within <strong>36 months</strong>. The bad news: you have to find £24k upfront. So the cleanest
        approach is to <strong>conclude missives on both transactions for the same date of entry</strong> —
        you sell the old one in the morning, buy the new one in the afternoon, and never own two
        homes. ADS doesn't apply.
      </p>

      <h2>Sell first, or buy first?</h2>
      <p>
        Both have trade-offs.
      </p>

      <h3>Sell first</h3>
      <p>
        You know exactly what you've got to spend. You're a "cash buyer" in negotiation terms (no
        chain). But you might end up homeless or in temporary rented accommodation if you can't find
        the right next property in time. In a hot market, this can mean six months of renting.
      </p>

      <h3>Buy first</h3>
      <p>
        You secure the next home before the old one sells. But you need a way to fund the purchase —
        either bridging finance, a let-to-buy mortgage on the old place, or paying ADS upfront and
        reclaiming it later. All three are expensive and add risk.
      </p>

      <h3>The middle path: simultaneous closing</h3>
      <p>
        Most movers aim for this. Both solicitors work to a single date of entry. Missives on each
        side are conditional on the other. It's stressful and requires good communication, but it's
        the cleanest financial outcome.
      </p>

      <h2>Mortgage portability</h2>
      <p>
        If your existing mortgage has a low fixed rate, ask your lender about porting it to the new
        property. You keep the rate, avoid early repayment charges, and just top up with extra
        borrowing if needed. Not all mortgages are portable, and approval isn't guaranteed — the
        lender re-underwrites based on your current circumstances.
      </p>

      <h2>How much can you offer?</h2>
      <p>
        Your borrowing capacity for the new mortgage uses the same income multiples as a first-time
        buyer (around 4.5x for solo, 4.49x joint). On top of that, you have your equity. The
        affordability calculation is:
      </p>
      <p>
        <strong>Maximum offer = max mortgage + (equity − overbid cash − LBTT − fees − cash buffer)</strong>
      </p>
      <p>
        The AyeHome calculator handles all of this if you tell it you're moving home and enter your
        equity figure as the deposit.
      </p>

      <h2>Timing the market</h2>
      <p>
        Conventional wisdom says spring is best for selling (more buyers, longer days, gardens look
        better). Late autumn and January tend to be slower. But if you're selling AND buying, you're
        on both sides of the market — slow markets favour buyers and fast ones favour sellers. A
        reasonable strategy is to list your current home in February or March and start hunting
        seriously once you've had a couple of viewings.
      </p>

      <h2>Things that catch movers out</h2>
      <ul>
        <li>Forgetting the early repayment charge on the existing mortgage.</li>
        <li>Underestimating estate agent fees on the sale side.</li>
        <li>Assuming the equity in their head matches the equity after fees and the redemption statement.</li>
        <li>Bidding aggressively on a new property before the old one has any noted interest.</li>
        <li>Falling for "we'll buy your home" quick-sale services that pay 70% of market value.</li>
      </ul>
    </GuideLayout>
  );
}
