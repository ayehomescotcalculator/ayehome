import { GuideLayout } from "@/components/GuideLayout";

export default function GuideTiming() {
  return (
    <GuideLayout
      title="Best time of year to buy a home in Scotland"
      description="Seasonal patterns in the Scottish property market — when overbid pressure eases, when stock is freshest, and how to time your search vs. your Decision in Principle."
      intro="The Scottish property market has a distinct rhythm. There's no perfect time to buy, but knowing the seasonal patterns can save you 3%–5% on overbid premium and weeks of stress."
      related={[
        { to: "/guides/overbidding-scotland", label: "Overbidding" },
        { to: "/guides/home-movers-scotland", label: "Moving home" },
        { to: "/guides/first-time-buyer-scotland", label: "First-time buyer guide" },
        { to: "/guides/mortgage-broker-vs-direct", label: "Broker vs. direct" },
      ]}
    >
      <h2>The annual cycle</h2>
      <p>
        Most years, the Scottish residential market follows a recognisable rhythm:
      </p>

      <h3>January–February: the slow start</h3>
      <p>
        Listings are at their lowest of the year. Sellers who haven't moved in autumn often relist
        in late January. Buyers are still recovering from Christmas spending. This is a relatively
        calm time — fewer closing dates, lower overbid premiums (often 2%–5% lower than spring),
        but also the smallest pool of properties.
      </p>

      <h3>March–May: the peak</h3>
      <p>
        New listings flood the market. Daylight returns, gardens look their best, families want to
        move before the summer holidays. Demand outstrips supply hardest in April and May. This is
        when Edinburgh and East Lothian see their highest overbid figures of the year — sometimes
        20%+ over Home Report value. Great if you're selling, brutal if you're buying.
      </p>

      <h3>June–August: a slight cool-down</h3>
      <p>
        Holiday season. Some buyers and sellers pause. Closing dates still happen but with smaller
        bidder pools. If you can be active in late July when many people are away, you can
        sometimes pick up properties that didn't generate the expected interest.
      </p>

      <h3>September–October: the autumn surge</h3>
      <p>
        Second-busiest period of the year. Sellers who didn't go in spring make their move.
        Families who want to be in for Christmas push hard. Overbid pressure returns, though
        usually a notch below the spring peak.
      </p>

      <h3>November–December: the buyer's window</h3>
      <p>
        Often the best buying window of the year. Sellers who are still on the market are often
        motivated. Closing dates are smaller. Overbid premiums drop — sometimes to 0% in markets
        outside Edinburgh's hottest postcodes. The trade-off is that the freshest, best-presented
        properties have already been bought.
      </p>

      <h2>Macro factors to watch</h2>
      <p>
        On top of the seasonal pattern, watch:
      </p>
      <ul>
        <li>
          <strong>Bank of England base rate decisions</strong> (eight times a year). When rates are
          rising, mortgage approvals slow and competition eases. When they're falling, demand
          surges back.
        </li>
        <li>
          <strong>Scottish Budget</strong> (December). Watch for changes to LBTT bands or the
          Additional Dwelling Supplement. ADS rose from 6% to 8% in December 2024.
        </li>
        <li>
          <strong>UK Budget</strong> (autumn). Affects mortgage tax relief, capital gains rules
          for landlords, and broader economic sentiment.
        </li>
      </ul>

      <h2>How to time your application</h2>
      <p>
        Get your Decision in Principle <em>before</em> you go viewing. A DIP lasts 60–90 days, so
        time it to cover your active hunting window. Best practice:
      </p>
      <ol>
        <li>Decide your target buying window (e.g. "we want to settle in October").</li>
        <li>Run AyeHome to confirm your real budget two months before you start viewing.</li>
        <li>Get your DIP about a month before you start viewing.</li>
        <li>Start viewing seriously and submitting offers.</li>
        <li>If your DIP expires, refresh it (most brokers can do this in 24 hours).</li>
      </ol>

      <h2>Should you wait for a price crash?</h2>
      <p>
        The honest answer: probably not. Scottish property prices have risen most years for the
        last decade, with brief pauses in 2008–2009 and 2022–2023. People who waited "for prices
        to drop" in 2015 or 2019 are still waiting and have paid 30%–50% more in rent. The sensible
        approach is to buy when you're personally ready (stable income, secure deposit, planning
        to stay 5+ years) — not when you're trying to time a market that experts get wrong almost
        every year.
      </p>

      <h2>Regional timing nuances</h2>
      <ul>
        <li>
          <strong>Edinburgh</strong> peaks hardest in April–May. The summer cool-down is real and
          worth waiting for if you have flexibility.
        </li>
        <li>
          <strong>St Andrews</strong> peaks in May–June (university year-end) for student-let
          investors.
        </li>
        <li>
          <strong>Aberdeen</strong> tends to follow oil-and-gas employment cycles more than
          seasonal patterns.
        </li>
        <li>
          <strong>Highland & Island holiday-home areas</strong> peak July–August.
        </li>
      </ul>

      <h2>The "right time" is personal</h2>
      <p>
        At the end of the day, the right time to buy is when you have a stable income, a deposit
        that comfortably covers the LTV tier you want, a property you can see yourself in for
        five-plus years, and a budget (run honestly through AyeHome) that won't leave you broke
        the day after settlement. Get those four things lined up and the macro timing matters
        much less than buyers think.
      </p>
    </GuideLayout>
  );
}
