import { GuideLayout } from "@/components/GuideLayout";

export default function GuideFTB() {
  return (
    <GuideLayout
      title="Complete guide to buying your first home in Scotland"
      description="Step-by-step guide for first-time buyers in Scotland: deposits, LBTT relief, the offers-over system, missives, and the order of operations from saving to keys."
      intro="Buying your first home is exciting, terrifying, and — in Scotland — completely different from anywhere else in the UK. Here's the entire process, in order, with the bits the bank's website won't tell you."
      related={[
        { to: "/guides/lbtt-explained", label: "LBTT explained" },
        { to: "/guides/deposit-strategies-scotland", label: "Deposit strategies" },
        { to: "/guides/overbidding-scotland", label: "Overbidding in Scotland" },
        { to: "/guides/home-report-explained", label: "The Home Report" },
      ]}
    >
      <h2>Step 1: Work out your real budget</h2>
      <p>
        Before you do anything else, get an honest number. Not "the bank's website said £280k" — your
        real budget after deposit, LBTT, legal fees, and the cash you'll need to overbid in your
        chosen area. The AyeHome calculator gives you that number in three minutes. Whatever you do,
        don't start house-hunting at the top of an inflated headline figure.
      </p>

      <h2>Step 2: Save your deposit (and your costs)</h2>
      <p>
        The minimum deposit for a Scottish residential mortgage is 5% of the Home Report value. In
        practice, most lenders give you the best rates at 10%, much better at 15%, and you unlock
        the cheapest deals at 25% or above. On top of the deposit, you need cash for:
      </p>
      <ul>
        <li><strong>LBTT</strong> — £0 up to £175k as a first-time buyer, then 2%, 5%, 10% on the slices above.</li>
        <li><strong>Solicitor fees</strong> — typically £1,200 to £2,500 including searches and registration.</li>
        <li><strong>Mortgage arrangement fee</strong> — £0 to £1,500, sometimes added to the loan.</li>
        <li><strong>Overbid cash</strong> — the amount you offer above the Home Report value (lenders won't fund this).</li>
        <li><strong>Moving costs</strong> — removals, white goods, immediate repairs. Budget £1k–£3k minimum.</li>
      </ul>
      <p>
        If you're saving in a Lifetime ISA, the government adds 25% on top — up to £1,000 a year of
        free money. It's specifically designed for first-time buyers and the cleanest deposit boost
        available.
      </p>

      <h2>Step 3: Get a Decision in Principle</h2>
      <p>
        A DIP (also called an Agreement in Principle) is a soft credit check the lender does to
        confirm they'd lend you roughly £X. It's not a binding offer, but you'll need one to
        register interest in most properties — and definitely to bid at a closing date. A broker can
        get you one across multiple lenders in 24–48 hours.
      </p>

      <h2>Step 4: Find a solicitor</h2>
      <p>
        In Scotland, the solicitor is involved from the start — they submit your offer, not the
        estate agent. Pick one before you start viewing seriously. Most charge a fixed fee for the
        whole conveyance and quote upfront. Cheap isn't always best; you want one who responds
        quickly when a closing date comes in.
      </p>

      <h2>Step 5: Start viewing properties</h2>
      <p>
        Search on Rightmove, Zoopla, S1Homes, and ESPC (Edinburgh and the Lothians). Filter by
        Home Report value, not asking price — the asking price is usually 10–25% lower than what the
        property will sell for. Read the Home Report (always provided free) for any property that
        interests you. Pay close attention to the Single Survey valuation and any Category 3 repair
        items.
      </p>

      <h2>Step 6: Note interest, then offer</h2>
      <p>
        Tell your solicitor to "note interest" with the seller's solicitor. This means you'll be
        notified if the property is going to a closing date. A closing date is the deadline by which
        all interested parties submit sealed bids — you only get one shot, and you don't know what
        anyone else has offered.
      </p>
      <p>
        Your offer is a formal legal document drafted by your solicitor. It includes the price, the
        date of entry you want, and any conditions (e.g. subject to mortgage approval, subject to
        certain repairs). Once accepted, you've started the conclusion of missives.
      </p>

      <h2>Step 7: Conclude missives</h2>
      <p>
        Missives are the chain of letters between solicitors that form the binding contract. Once
        missives conclude, you're legally committed to buy — backing out costs you serious money. So
        you only conclude missives once your mortgage offer is in writing, the searches are clean,
        and you're 100% ready to proceed. Typical timeline: 4–8 weeks from offer accepted.
      </p>

      <h2>Step 8: Mortgage offer</h2>
      <p>
        Your broker submits the full application after offer acceptance. The lender does a hard
        credit check, instructs a property valuation (sometimes desktop, sometimes physical), and
        underwrites the application. Mortgage offers usually arrive 2–4 weeks later and are valid
        for 3–6 months.
      </p>

      <h2>Step 9: Settle and get the keys</h2>
      <p>
        On the date of entry, your solicitor transfers the funds and you collect the keys (usually
        from the seller's estate agent or solicitor). LBTT gets paid by your solicitor within 30
        days. You're done.
      </p>

      <h2>Common first-time buyer mistakes</h2>
      <ul>
        <li>Budgeting at asking price instead of likely sale price.</li>
        <li>Forgetting LBTT, even with first-time buyer relief on properties over £175k.</li>
        <li>Not getting a DIP before viewing — you can't bid without one.</li>
        <li>Picking a solicitor who's slow to respond when a closing date appears.</li>
        <li>Bidding at the very top of your budget with no buffer for surprises.</li>
      </ul>

      <h2>Schemes worth knowing about</h2>
      <p>
        The Help to Buy scheme has ended in Scotland but a handful of niche options remain:
      </p>
      <ul>
        <li><strong>LIFT (Low-cost Initiative for First Time Buyers)</strong> — shared equity in selected new-builds.</li>
        <li><strong>Open Market Shared Equity</strong> — government takes a stake in any qualifying property.</li>
        <li><strong>First Home Fund</strong> — closed to new applications but worth checking annually for revivals.</li>
      </ul>
      <p>
        These schemes are means-tested and have property value caps — usually around £200k. Your
        broker can tell you whether you'd qualify.
      </p>
    </GuideLayout>
  );
}
