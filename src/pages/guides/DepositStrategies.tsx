import { GuideLayout } from "@/components/GuideLayout";

export default function GuideDeposit() {
  return (
    <GuideLayout
      title="Deposit strategies for Scottish buyers: how much do you really need?"
      description="A complete guide to mortgage deposits in Scotland — 5%, 10%, 25% trade-offs, the LISA boost, gifted deposits, and shared equity schemes."
      intro="The deposit determines your interest rate, your monthly payment, and which lenders will even talk to you. Here's how each deposit tier actually changes the maths — and how to maximise yours legitimately."
      related={[
        { to: "/guides/first-time-buyer-scotland", label: "First-time buyer guide" },
        { to: "/guides/lbtt-explained", label: "LBTT explained" },
        { to: "/guides/joint-mortgage-scotland", label: "Joint mortgages" },
        { to: "/guides/overbidding-scotland", label: "Overbidding" },
      ]}
    >
      <h2>The Loan-to-Value (LTV) tiers that matter</h2>
      <p>
        Lenders price mortgages in LTV bands. Crossing a band threshold typically saves 0.2%–0.5%
        on your interest rate — which on a £200k mortgage is £400–£1,000 a year. The bands you
        care about:
      </p>
      <ul>
        <li><strong>95% LTV</strong> (5% deposit) — minimum entry point. Limited lenders, highest rates, often fees.</li>
        <li><strong>90% LTV</strong> (10% deposit) — most lenders compete here. Significantly cheaper than 95%.</li>
        <li><strong>85% LTV</strong> (15% deposit) — another decent rate drop.</li>
        <li><strong>80% LTV</strong> (20% deposit) — solid pricing, lots of choice.</li>
        <li><strong>75% LTV</strong> (25% deposit) — best high-street rates begin here.</li>
        <li><strong>60% LTV</strong> (40% deposit) — absolute lowest rates available.</li>
      </ul>
      <p>
        The biggest jumps in pricing tend to be at the 95% → 90% step and the 85% → 75% step. If
        you can scrape together an extra few thousand to cross a threshold, the lifetime saving
        often dwarfs the effort.
      </p>

      <h2>The Lifetime ISA</h2>
      <p>
        The LISA is the single best deposit booster available to UK first-time buyers. You can pay
        in up to £4,000 a year and the government adds 25% — up to £1,000 of free money annually.
        Two adults each maxing their LISA for five years adds £10,000 of bonus to your deposit.
      </p>
      <p>
        Restrictions: you must be 18–39 to open one, you can only use it on a property up to
        £450,000, you must hold it for 12 months before using, and if you withdraw for any other
        reason you lose the bonus plus a small penalty. For first-time buyers in Scotland, where
        most properties sell well under £450k, it's a no-brainer.
      </p>

      <h2>Gifted deposits</h2>
      <p>
        Money from parents (or grandparents) toward your deposit is allowed by virtually all
        lenders — usually with a few documentary requirements:
      </p>
      <ul>
        <li>A signed letter from the gifter confirming the money is a gift, not a loan.</li>
        <li>Confirmation that the gifter has no claim on the property and won't be living there.</li>
        <li>Source-of-funds evidence from the gifter (where the money came from).</li>
      </ul>
      <p>
        A small number of lenders also accept loans from family — but they'll add the loan
        repayment to your monthly commitments, reducing your borrowing.
      </p>

      <h2>Shared equity in Scotland</h2>
      <p>
        With Help to Buy ended, the main shared-equity options remaining in Scotland are:
      </p>
      <ul>
        <li>
          <strong>LIFT (Low-cost Initiative for First Time Buyers)</strong> — for new-build
          properties from participating developers. The Scottish Government takes a 10–40%
          equity stake.
        </li>
        <li>
          <strong>Open Market Shared Equity</strong> — same idea but on any qualifying property
          on the open market. Means-tested and capped on property value.
        </li>
      </ul>
      <p>
        Both reduce your deposit requirement and your monthly mortgage payment because you're
        only mortgaging part of the property. The downside is that when you sell (or buy out the
        government's share), you owe back the same percentage of the then-current value — so if the
        property has appreciated, the government's share has appreciated with it.
      </p>

      <h2>The smart way to size your deposit</h2>
      <p>
        Counter-intuitively, it's not always right to put down the maximum deposit you can. If you
        empty your savings to hit 25% LTV but leave yourself with no liquid cash for the first
        three months, you're one boiler breakdown away from going into debt. Better to put down
        20% (still a great LTV tier) and keep £5k in reserve.
      </p>
      <p>
        The framework is:
      </p>
      <ol>
        <li>Work out the LTV tier that gets you the best rate you'll qualify for.</li>
        <li>Work out the cash you need for LBTT, fees, overbid, and post-completion buffer.</li>
        <li>Whatever's left becomes the actual deposit. If it's between two LTV tiers, push to the higher one.</li>
      </ol>

      <h2>Where to keep your deposit while saving</h2>
      <p>
        Money you'll need within 12 months should be in cash savings — premium easy-access at the
        best high-street rate, or a regular saver if you can commit to monthly payments. Money you
        won't need for 2+ years can sit in a Cash ISA or LISA. Anything in stocks and shares is too
        volatile for a deposit you might need next spring.
      </p>

      <h2>What lenders need to see</h2>
      <p>
        At application, expect to provide three to six months of bank statements showing the
        deposit accumulating (or being gifted). Lenders are looking for clean evidence — not money
        appearing from nowhere, no large unexplained transfers, no gambling. If the deposit was
        gifted in a single transfer, the gifter's bank statements may be requested too.
      </p>
    </GuideLayout>
  );
}
