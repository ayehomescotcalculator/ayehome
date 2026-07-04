import { GuideLayout } from "@/components/GuideLayout";

export default function GuideJoint() {
  return (
    <GuideLayout
      title="Joint mortgages in Scotland: how lenders really assess two incomes"
      description="A practical guide to joint mortgage applications in Scotland — income multiples, joint debts, and how to structure your application for the best outcome."
      intro="Two incomes don't simply add up to double borrowing. Lenders apply specific joint income multiples, weight commitments differently, and care about both applicants' credit profiles. Here's how it actually works."
      related={[
        { to: "/guides/first-time-buyer-scotland", label: "First-time buyer guide" },
        { to: "/guides/mortgage-affordability-mistakes", label: "Common mistakes" },
        { to: "/guides/mortgage-broker-vs-direct", label: "Broker vs. direct" },
        { to: "/guides/deposit-strategies-scotland", label: "Deposit strategies" },
      ]}
    >
      <h2>How lenders calculate joint borrowing</h2>
      <p>
        Most high-street lenders use an income multiple of around <strong>4.49x joint income</strong> for
        joint applications — slightly lower than the 4.5x they'll offer a strong solo applicant. So
        two people earning £30,000 each don't borrow £30k × 4.5 × 2 = £270,000. They borrow
        £60,000 × 4.49 = <strong>£269,400</strong>. Close, but not the same.
      </p>
      <p>
        A handful of specialist lenders go up to 5x or even 6x for high earners (typically
        £75,000+ joint), and a small group offer up to 4.75x for solid joint applicants. Your
        broker is the only person who can tell you exactly which lender will stretch furthest for
        your specific profile.
      </p>

      <h2>What counts as income</h2>
      <p>
        For employed applicants, lenders use:
      </p>
      <ul>
        <li>Basic salary (always 100%).</li>
        <li>Guaranteed bonuses or commission (typically 100%).</li>
        <li>Discretionary bonuses (usually 50%).</li>
        <li>Overtime (50% to 100%, depends on lender and history).</li>
        <li>Allowances (car, location): varies — get a broker to check.</li>
      </ul>
      <p>
        For self-employed applicants, most lenders want 2–3 years of accounts or SA302s and use
        the average net profit (or salary + dividends if a Ltd company director). One year of
        trading is acceptable to a small number of lenders.
      </p>

      <h2>Joint debts and commitments</h2>
      <p>
        Every monthly debt comes off your borrowing capacity. Lenders look at:
      </p>
      <ul>
        <li>Personal loans and car finance — full monthly payment counted.</li>
        <li>Credit card balances — typically 3% of the balance counted as a monthly commitment, even if you pay it off in full each month.</li>
        <li>Student loans — yes, the monthly deduction counts.</li>
        <li>Child maintenance and childcare costs — yes, both.</li>
        <li>Existing mortgage if not being redeemed (e.g. a buy-to-let).</li>
      </ul>
      <p>
        A £400/month car finance payment can knock around £20,000 off your maximum borrowing. Pay
        off small debts before applying if you can — it materially boosts the offer.
      </p>

      <h2>Both applicants get credit-checked</h2>
      <p>
        On a joint application, both credit files are pulled. The lender uses the lower score, not
        the average. If one of you has a thin file, missed payments, or a default in the last
        six years, it can sink the whole application or push you to a more expensive sub-prime
        lender. Pull both Experian and ClearScore reports before applying so there are no surprises.
      </p>

      <h2>Joint tenants vs. tenants in common</h2>
      <p>
        In Scotland, the equivalents are <strong>joint title with survivorship</strong> (the property
        passes automatically to the surviving co-owner if one of you dies) or <strong>joint title in
        common</strong> (each of you owns a defined share, which can be unequal, and your share
        passes by your will). Most couples buying together default to survivorship; friends or
        family buying together usually choose common ownership with a percentage split. Your
        solicitor will discuss the options at offer stage.
      </p>

      <h2>Proportional contributions</h2>
      <p>
        If one of you is putting in significantly more deposit, ask your solicitor to draft a Minute
        of Agreement recording the percentage split and what happens if you sell. It costs a few
        hundred pounds and prevents very ugly arguments years later.
      </p>

      <h2>What happens if you split up?</h2>
      <p>
        One of you needs to either buy the other out (refinancing into a sole mortgage based on
        their income alone) or both of you sell and split the proceeds. The mortgage stays joint
        until it's redeemed — neither of you can simply walk away. This is why the Minute of
        Agreement above is worth every penny.
      </p>

      <h2>Maximising your joint application</h2>
      <ul>
        <li>Both register on the electoral roll at your current address before applying.</li>
        <li>Keep credit utilisation under 30% on each applicant's cards in the three months before applying.</li>
        <li>Avoid any new credit applications in the six months pre-mortgage (every hard search shows).</li>
        <li>Pay off small debts to free up affordability — even £100/month makes a real difference.</li>
        <li>Don't change jobs in the three months before application unless it's a clear pay rise.</li>
        <li>Use a broker who can see all lenders' criteria, not just one.</li>
      </ul>
    </GuideLayout>
  );
}
