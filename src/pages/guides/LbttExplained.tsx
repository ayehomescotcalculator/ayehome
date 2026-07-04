import { GuideLayout } from "@/components/GuideLayout";

export default function GuideLBTT() {
  return (
    <GuideLayout
      title="LBTT explained: how Scotland's stamp duty actually works"
      description="A complete guide to Land and Buildings Transaction Tax (LBTT) in Scotland — bands, first-time buyer relief, the additional dwelling supplement, and worked examples."
      intro="Land and Buildings Transaction Tax (LBTT) is the Scottish equivalent of Stamp Duty Land Tax. It's one of the biggest cash costs of buying a home — and almost every UK calculator gets it wrong because they default to the English bands."
      related={[
        { to: "/guides/first-time-buyer-scotland", label: "First-time buyer guide" },
        { to: "/guides/home-movers-scotland", label: "Moving home in Scotland" },
        { to: "/guides/mortgage-affordability-mistakes", label: "Common affordability mistakes" },
        { to: "/guides/overbidding-scotland", label: "Overbidding in Scotland" },
      ]}
    >
      <h2>What is LBTT?</h2>
      <p>
        LBTT is a tax you pay to Revenue Scotland when you buy a residential property in Scotland.
        It replaced UK Stamp Duty Land Tax in April 2015. The rate you pay depends on the price of
        the property, whether it's your only home, and whether you qualify for first-time buyer
        relief. Importantly, LBTT is a <strong>progressive</strong> tax — like income tax — so each
        slice of the price is taxed at a different rate, not the whole thing at one rate.
      </p>

      <h2>The current LBTT bands (residential)</h2>
      <p>
        For a standard residential purchase (buying a home you'll live in, no other properties), the
        bands are:
      </p>
      <ul>
        <li>Up to £145,000 — <strong>0%</strong></li>
        <li>£145,001 to £250,000 — <strong>2%</strong></li>
        <li>£250,001 to £325,000 — <strong>5%</strong></li>
        <li>£325,001 to £750,000 — <strong>10%</strong></li>
        <li>Over £750,000 — <strong>12%</strong></li>
      </ul>
      <p>
        So on a £280,000 purchase, you pay 0% on the first £145k, 2% on the next £105k (£2,100), and
        5% on the final £30k (£1,500) — a total of <strong>£3,600</strong>.
      </p>

      <h2>First-time buyer relief</h2>
      <p>
        If you've never owned a home anywhere in the world, you qualify for first-time buyer relief.
        This raises your 0% threshold from £145,000 to <strong>£175,000</strong>, saving you up to
        £600. It applies on properties up to any price — there's no upper limit. The relief is on
        the first £175k slice only; everything above is taxed at standard rates.
      </p>
      <p>
        A first-time buyer purchasing at £200,000 pays 0% on the first £175k and 2% on the next
        £25k = <strong>£500</strong>. The same property bought by someone who already owns elsewhere
        would attract £1,100 of LBTT.
      </p>

      <h2>The Additional Dwelling Supplement (ADS)</h2>
      <p>
        Here's the trap that catches a lot of buyers. If, on the day you complete, you own any other
        residential property anywhere in the world (including buy-to-lets, a share of an inherited
        flat, or your old home that hasn't sold yet), you pay an extra <strong>8% ADS</strong> on top
        of the standard LBTT — and it applies to the <em>whole</em> purchase price, not just the
        slice above £40,000.
      </p>
      <p>
        On a £250,000 purchase, the standard LBTT is £2,100. If ADS applies, you also pay 8% of
        £250,000 = <strong>£20,000 extra</strong>. That's £22,100 total instead of £2,100.
      </p>

      <h3>The 36-month ADS refund</h3>
      <p>
        If you're buying a new main residence but your old one hasn't sold yet, you have to pay ADS
        upfront — but you can <strong>reclaim it</strong> if you sell your previous main residence
        within 36 months. It used to be 18 months; the Scottish Government extended it. You apply
        for the refund through Revenue Scotland once the sale completes.
      </p>

      <h2>Non-residential and mixed-use</h2>
      <p>
        If you're buying a property that includes commercial elements (a shop with a flat above,
        a working farm), different bands apply with much lower rates. Most buyers don't need to
        worry about these.
      </p>

      <h2>When and how do you pay?</h2>
      <p>
        Your solicitor handles the LBTT return as part of the conveyancing. You provide them with the
        funds before completion, they file the return with Revenue Scotland within 30 days of
        the effective date, and HMRC pays the cash directly. There's no separate process for you to
        manage — but you absolutely need to have the money ready.
      </p>

      <h2>How LBTT changes your real budget</h2>
      <p>
        This is where most calculators fail Scottish buyers. LBTT is a <strong>cash cost</strong> —
        it doesn't get added to your mortgage. So if your maximum mortgage is £200,000 and your
        deposit is £30,000, you can't actually buy a £230,000 house. You can only buy a property
        where £200k mortgage + £30k deposit covers the price <em>and</em> the LBTT bill <em>and</em>
        your solicitor fees.
      </p>
      <p>
        On a £230,000 purchase, you'd owe LBTT of £1,800 plus around £1,500 in legal fees — so
        you'd actually be £3,300 short. The AyeHome calculator works backwards from your total cash
        position to find the exact maximum offer you can make without running out of money.
      </p>

      <h2>Will the LBTT bands change?</h2>
      <p>
        The Scottish Government reviews LBTT each year as part of the Scottish Budget. The bands
        haven't moved much since 2015 (the first-time buyer relief was added in 2018), but ADS has
        been increased twice — most recently from 6% to 8% in December 2024. Always check the live
        bands before completing any large transaction.
      </p>

      <h2>Quick LBTT cheat sheet</h2>
      <ul>
        <li>Buying your only home? Standard bands apply.</li>
        <li>First-time buyer? 0% threshold rises to £175,000.</li>
        <li>Already own anywhere? Add 8% ADS to the whole price.</li>
        <li>Selling your old home within 36 months? You can reclaim ADS.</li>
        <li>The bill is paid in cash by your solicitor — don't forget to fund it.</li>
      </ul>
    </GuideLayout>
  );
}
