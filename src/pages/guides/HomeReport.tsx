import { GuideLayout } from "@/components/GuideLayout";

export default function GuideHomeReport() {
  return (
    <GuideLayout
      title="The Home Report: what it is, what it isn't, and why it matters for your mortgage"
      description="Everything Scottish buyers need to know about the Home Report — Single Survey, Property Questionnaire, Energy Report — and why your lender only mortgages up to the surveyor's valuation."
      intro="Every property for sale in Scotland (with a few exceptions) comes with a free Home Report. Read it properly before you bid, because the Single Survey valuation is the single biggest input into your mortgage."
      related={[
        { to: "/guides/overbidding-scotland", label: "Overbidding in Scotland" },
        { to: "/guides/lbtt-explained", label: "LBTT explained" },
        { to: "/guides/first-time-buyer-scotland", label: "First-time buyer guide" },
        { to: "/guides/mortgage-affordability-mistakes", label: "Common mistakes" },
      ]}
    >
      <h2>What's in a Home Report?</h2>
      <p>The Home Report has three parts:</p>
      <ul>
        <li>
          <strong>Single Survey</strong> — a chartered surveyor's inspection of the property,
          including a market valuation and condition ratings (Categories 1, 2, and 3) for every
          element of the building.
        </li>
        <li>
          <strong>Property Questionnaire</strong> — a form filled in by the seller, covering things
          like council tax band, parking, service charges, alterations, neighbour disputes, and
          past flooding.
        </li>
        <li>
          <strong>Energy Report</strong> — the EPC rating (A to G), running costs, and recommended
          improvements.
        </li>
      </ul>

      <h2>The Single Survey valuation is everything</h2>
      <p>
        The number on the Single Survey is what your lender will mortgage against — full stop. If
        the surveyor values the property at £250,000 and you offer £280,000, your lender treats it
        as a £250,000 property. Your maximum loan is calculated against £250k, and the £30k gap is
        your problem to fund in cash.
      </p>
      <p>
        This is why every "what can I afford?" calculator that ignores overbidding is dangerously
        wrong for Scotland.
      </p>

      <h2>The condition categories explained</h2>
      <ul>
        <li>
          <strong>Category 1</strong> — No immediate action or repair needed. Standard wear and tear.
        </li>
        <li>
          <strong>Category 2</strong> — Repairs or replacement requiring future attention, but it
          can wait. Budget for it but don't panic.
        </li>
        <li>
          <strong>Category 3</strong> — Urgent repair or replacement. Lender attention. Could affect
          your mortgage offer or be a condition of lending. Read these very carefully.
        </li>
      </ul>
      <p>
        A Cat 3 on the roof or rising damp can mean the lender either reduces the loan, retains
        money until repairs are done, or refuses entirely. A Cat 3 on a piece of guttering is
        nothing to worry about.
      </p>

      <h2>What surveyors miss</h2>
      <p>
        The Home Report Single Survey is a Level 2 survey — broadly equivalent to a Homebuyer's
        Report in England. It's a visual inspection. The surveyor doesn't lift floorboards, move
        furniture, or test the roof from above. For older properties, listed buildings, or anything
        unusual, consider commissioning your own Level 3 Building Survey for £600–£1,000. It's the
        cheapest insurance you'll ever buy.
      </p>

      <h2>The Property Questionnaire — read every line</h2>
      <p>
        Things to look for in particular:
      </p>
      <ul>
        <li>Has the property ever flooded? (Section relating to past flooding events.)</li>
        <li>Are there any unresolved neighbour disputes?</li>
        <li>Is there a factor (a managing agent for shared common parts)? What does the factor charge?</li>
        <li>Have there been any alterations or extensions, and was permission obtained?</li>
        <li>Council tax band — verify on the Scottish Assessors' website if it looks low for the size.</li>
      </ul>

      <h2>The Energy Report</h2>
      <p>
        The EPC rating affects running costs and, increasingly, mortgage availability. Some lenders
        offer "green mortgage" rate discounts for properties rated B or above. Properties rated F
        or G can be hard to remortgage in future and may face regulatory restrictions on
        rentability — worth knowing if you might let it out one day.
      </p>

      <h2>How fresh is the Home Report?</h2>
      <p>
        Home Reports are valid for 12 weeks from listing. After that, the seller can either pay for
        a refresh or accept that lenders will require a new one. If you're buying a property that's
        been on the market for several months without a refresh, expect your lender to want a fresh
        valuation — which can come in lower (or higher) than the original.
      </p>

      <h2>Refreshing or challenging the valuation</h2>
      <p>
        If you genuinely believe the surveyor has under-valued the property (this is rare in a hot
        market), you can ask your lender to instruct a fresh valuation, sometimes against your own
        evidence of comparable sales. It rarely shifts the figure significantly. The opposite —
        challenging an over-valuation that means your offer is now treated as <em>at</em>
        valuation — never works.
      </p>

      <h2>Properties without a Home Report</h2>
      <p>
        New-build properties don't need one. Auction properties, executor sales, and a handful of
        other categories can also be exempt. In those cases your lender will commission their own
        valuation, paid for by you (typically £200–£400).
      </p>
    </GuideLayout>
  );
}
