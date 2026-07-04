import { GuideLayout } from "@/components/GuideLayout";

export default function GuideMistakes() {
  return (
    <GuideLayout
      title="Common mortgage affordability mistakes Scottish buyers make"
      description="The most frequent — and most expensive — mistakes Scottish buyers make when working out what they can afford. Learn how to avoid each one."
      intro="Every week we hear from buyers who got their numbers wrong and only found out at the worst possible time. Here are the seven most common affordability mistakes, in rough order of how much money they've cost real people."
      related={[
        { to: "/guides/lbtt-explained", label: "LBTT explained" },
        { to: "/guides/overbidding-scotland", label: "Overbidding" },
        { to: "/guides/deposit-strategies-scotland", label: "Deposit strategies" },
        { to: "/guides/mortgage-broker-vs-direct", label: "Broker vs. direct" },
      ]}
    >
      <h2>Mistake 1: Treating the asking price as the buying price</h2>
      <p>
        In Edinburgh, the average property sells for around 12% above asking. If you budget at
        asking and end up bidding 12% above, you're suddenly £30k–£50k out of pocket — and that's
        cash, not mortgage, because lenders only mortgage up to the Home Report valuation. Always
        budget at asking price plus your regional overbid premium plus a little buffer for the
        property you really want.
      </p>

      <h2>Mistake 2: Forgetting LBTT entirely</h2>
      <p>
        Most online calculators assume English Stamp Duty (zero up to £250k for non-FTBs). Scottish
        buyers pay LBTT, which kicks in at £145,001. On a £250k purchase that's £2,100 extra cash
        you weren't expecting. Worse, if you already own anywhere in the world (including a share
        of an inherited flat), you owe an extra 8% ADS — which is £20,000 on the same purchase.
      </p>

      <h2>Mistake 3: Counting the deposit twice</h2>
      <p>
        A common mental trap: "I have £40k deposit and the bank will lend me £200k, so I can buy a
        £240k house." Wrong. The £40k deposit also has to cover LBTT (£1,800), legal fees (£1,500),
        moving costs (£1,500), and the overbid (which might be £20k–£30k). After all that, your
        actual usable deposit toward the £240k purchase is more like £5k–£15k, which means you
        can't afford it without dropping your target.
      </p>

      <h2>Mistake 4: Ignoring the cash buffer</h2>
      <p>
        Buyers who throw every last pound at the deposit and LBTT bill end up with no money for the
        first month of bills, no white goods, no buffer for the boiler that breaks in week three.
        Always keep at least £1,000–£3,000 of liquid cash after completion. The AyeHome calculator
        enforces a £1k floor by default and lets you raise it.
      </p>

      <h2>Mistake 5: Miscounting joint income</h2>
      <p>
        Two salaries don't simply add together. Joint applications use a slightly lower income
        multiple than the best solo applicant (4.49x vs. 4.5x), discretionary bonuses are halved,
        and both applicants' debts come off the joint pot. The real joint borrowing capacity is
        usually a few percent lower than buyers expect.
      </p>

      <h2>Mistake 6: Not stress-testing the monthly payment</h2>
      <p>
        Lenders test affordability against a "stress rate" that's 1%–3% above the actual rate,
        because they need to know you'd cope if rates rose. If your real-rate monthly payment is
        £1,200 but the stress-rate payment is £1,700, the lender uses the £1,700 figure. Buyers
        who only model the real-rate payment are systematically over-estimating what they can
        borrow.
      </p>

      <h2>Mistake 7: Forgetting moving costs</h2>
      <p>
        Removals, white goods, immediate redecoration, the council tax overlap, the new sofa for
        the bigger living room. Real-world moving costs run £2k–£5k for an average move. They're
        not part of your mortgage. They come out of post-completion cash. Plan for them or borrow
        less than your absolute maximum so you have headroom.
      </p>

      <h2>Bonus mistake: relying on yesterday's mortgage rate</h2>
      <p>
        A 5-year fix arranged in 2021 at 1.7% was a different financial product to the same fix
        arranged in 2024 at 4.5%. Your monthly payment doubles. Buyers who haven't run a fresh
        affordability calculation in the last 12 months are working with stale numbers. Always
        re-run the calculator before viewing properties seriously.
      </p>

      <h2>How to avoid all of these in one move</h2>
      <p>
        Use the AyeHome calculator. It's literally built around these traps — the LBTT calculation
        runs against live Revenue Scotland bands, the regional overbid defaults are baked in, the
        affordability uses a stress rate, the cash buffer is enforced, and the result is the
        maximum offer that survives all of those tests at once.
      </p>
    </GuideLayout>
  );
}
