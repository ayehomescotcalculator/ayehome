import { GuideLayout } from "@/components/GuideLayout";

export default function GuideBroker() {
  return (
    <GuideLayout
      title="Should you use a mortgage broker or go direct to the bank?"
      description="A balanced guide to the broker-vs-direct decision for Scottish mortgage applicants — fees, market access, paperwork, and when each option makes sense."
      intro="The mortgage market has hundreds of products from 90+ lenders. Going direct gives you access to one of them. A whole-of-market broker shows you all of them. But brokers cost money — sometimes. Here's when each route is right."
      related={[
        { to: "/guides/joint-mortgage-scotland", label: "Joint mortgages" },
        { to: "/guides/first-time-buyer-scotland", label: "First-time buyer guide" },
        { to: "/guides/deposit-strategies-scotland", label: "Deposit strategies" },
        { to: "/guides/mortgage-affordability-mistakes", label: "Common mistakes" },
      ]}
    >
      <h2>What a broker actually does</h2>
      <p>
        A regulated mortgage broker takes your details once, runs them against criteria from a
        panel of lenders (whole-of-market means all of them, restricted means a defined list), and
        recommends the most suitable product for your circumstances. They prepare the application,
        chase the lender, liaise with your solicitor, and handle the paperwork through to offer.
      </p>
      <p>
        Crucially, they see lender criteria you never will — internal underwriting notes, recent
        case-by-case approvals, lenders that will accept your specific income type, and which
        underwriters tend to be sticky on certain documents. That's the real value, and it's
        invisible from the outside.
      </p>

      <h2>What "going direct" means</h2>
      <p>
        You walk into your existing bank (or apply online) and ask them what they'll lend you. They
        only show you their own products. You have to assess your own affordability against their
        rules, gather your own documents in the right format, and resolve any underwriting
        questions yourself.
      </p>
      <p>
        For a textbook applicant — employed PAYE, clean credit, 25%+ deposit, buying within
        established affordability multiples — going direct can be straightforward and free. But if
        anything about your application is non-standard, you're shopping at one shop when there
        are 90.
      </p>

      <h2>How brokers get paid</h2>
      <p>
        Three models:
      </p>
      <ul>
        <li>
          <strong>Fee-free</strong>. The broker takes a procuration fee from the lender — typically
          0.3%–0.4% of the loan. You pay nothing. Most online brokers and many independent firms
          work this way for residential cases.
        </li>
        <li>
          <strong>Fixed fee</strong>. £300–£500 paid by you on application or completion. Common
          with brokers serving the self-employed or specialist cases.
        </li>
        <li>
          <strong>Hourly or percentage</strong>. Less common, used for very complex cases (high
          net worth, foreign income, multiple properties).
        </li>
      </ul>
      <p>
        Always ask upfront in writing exactly what the broker will charge. A regulated firm has to
        disclose this in their Initial Disclosure Document.
      </p>

      <h2>When to definitely use a broker</h2>
      <ul>
        <li>You're self-employed — sole trader, Ltd company director, contractor, freelancer.</li>
        <li>You have any credit blip in the last six years (default, CCJ, missed payment).</li>
        <li>You're buying with non-standard income (commission heavy, irregular bonuses, foreign currency).</li>
        <li>You want a 95% LTV mortgage and your lender of choice has tightened criteria.</li>
        <li>You have any unusual property type (ex-council, leasehold flat above a shop, listed building).</li>
        <li>You're a first-time buyer — they'll save you weeks of confusion.</li>
        <li>You're remortgaging and want to compare across the whole market.</li>
      </ul>

      <h2>When going direct is fine</h2>
      <ul>
        <li>You're remortgaging with your existing lender on a product transfer.</li>
        <li>You've already used a broker and want to compare your existing bank's "loyalty" rates.</li>
        <li>You're buying a textbook property with 25%+ deposit, employed income, clean credit, and you don't mind doing the paperwork.</li>
      </ul>

      <h2>Online brokers vs. local brokers</h2>
      <p>
        Online brokers (Habito, Mojo, L&C) tend to be fee-free, quick, and fine for straightforward
        cases. Local brokers in Scotland often have stronger relationships with Scottish lenders
        and a better understanding of the conveyancing timeline — which matters when you're trying
        to settle missives. For anything non-standard, a good local broker is worth the (often
        non-existent) fee.
      </p>

      <h2>Questions to ask any broker before signing</h2>
      <ul>
        <li>Are you whole-of-market or restricted?</li>
        <li>How are you paid — by me, by the lender, or both?</li>
        <li>Are you regulated by the FCA? (Check the Register at fca.org.uk.)</li>
        <li>What's your typical turnaround from DIP to offer?</li>
        <li>Have you placed cases with [your specific lender of interest] in the last six months?</li>
      </ul>

      <h2>The hybrid approach</h2>
      <p>
        Many savvy buyers use both. Get a broker to scope the market and confirm the best deal.
        Then ask your existing bank what they'd offer you as an existing customer. Sometimes the
        bank matches or beats the broker's product because they want to keep you. You've used the
        broker's expertise to set the benchmark — and then chosen freely.
      </p>
    </GuideLayout>
  );
}
