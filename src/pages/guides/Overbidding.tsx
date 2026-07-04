import { GuideLayout } from "@/components/GuideLayout";

export default function GuideOverbidding() {
  return (
    <GuideLayout
      title="Overbidding in Scotland: how much above the Home Report should you offer?"
      description="A region-by-region guide to overbidding in Scotland — why properties go above asking, what overbid premium to budget for, and the cash you need on top of the mortgage."
      intro="In most of urban Scotland, the asking price is a starting line, not a finish line. Properties routinely sell for 5%–25% above the Home Report value. Here's how to think about overbid cash, region by region."
      related={[
        { to: "/guides/home-report-explained", label: "The Home Report" },
        { to: "/guides/lbtt-explained", label: "LBTT explained" },
        { to: "/guides/best-time-to-buy-scotland", label: "Best time to buy" },
        { to: "/guides/mortgage-affordability-mistakes", label: "Common mistakes" },
      ]}
    >
      <h2>Why Scottish properties go over asking</h2>
      <p>
        Scotland uses an "offers over" system. The Home Report includes a Single Survey valuation —
        the surveyor's professional opinion of market value. The asking price is set somewhere
        below that valuation, often 5%–10% below, deliberately, to attract a wide pool of bidders.
        When demand outstrips supply (which it does in most of urban Scotland most of the time),
        buyers compete via sealed bids at a "closing date" and the property sells well above asking.
      </p>
      <p>
        From the seller's perspective, this is rational — start low to get viewings, then let buyers
        bid each other up. From the buyer's perspective, it means you need a clear strategy for how
        much above the asking price you're willing to go.
      </p>

      <h2>The lender's role</h2>
      <p>
        This is the bit most buyers don't realise: <strong>lenders only mortgage up to the Home
        Report valuation</strong>, never the price you actually pay. So if a property has a Home
        Report valuation of £250,000, you offer £280,000, and you have a 10% deposit (£25,000),
        your mortgage is based on £250k − £25k = £225k. The extra £30,000 of overbid comes 100%
        from your own cash. You'd need £30k overbid + £25k deposit + LBTT + fees ≈ £62,000 of
        liquid cash to complete that purchase.
      </p>

      <h2>Regional overbid premiums (2025 averages)</h2>
      <p>
        These are typical figures from ESPC and Registers of Scotland data. Hot postcodes within
        each region often run higher.
      </p>
      <ul>
        <li><strong>Edinburgh & East Lothian</strong> — 8% to 18% over Home Report value, sometimes 25%+ for prime EH3, EH4, EH9, EH10.</li>
        <li><strong>Glasgow West End & Southside</strong> — 5% to 15% over.</li>
        <li><strong>Glasgow North & East</strong> — 0% to 8% over, occasionally at valuation.</li>
        <li><strong>Stirling, Falkirk, central belt commuter towns</strong> — 5% to 12% over.</li>
        <li><strong>Aberdeen & Aberdeenshire</strong> — often at or below valuation, occasional bidding wars in city-centre Victorians.</li>
        <li><strong>Dundee</strong> — 0% to 8% over.</li>
        <li><strong>Highlands & Islands</strong> — generally 0% to 5%, but family homes in Inverness can go higher.</li>
        <li><strong>Borders, Dumfries & Galloway</strong> — typically at valuation.</li>
        <li><strong>Fife (St Andrews)</strong> — 10% to 25% over for university-zone properties.</li>
      </ul>

      <h2>How to set your overbid number</h2>
      <p>
        For your specific property, do three things:
      </p>
      <ol>
        <li>Ask the selling agent what the Home Report valuation is (if not already on the listing).</li>
        <li>Ask how many notes of interest the property has had so far. Five or fewer is calm; ten-plus means you're going to a closing date and competition is real.</li>
        <li>Look at sold prices for similar properties in the same postcode on the Registers of Scotland or ESPC's sold price tool. Compare those figures to the Home Reports of those sales (Home Reports are public for 12 weeks after listing).</li>
      </ol>
      <p>
        If three comparable properties sold for 12% over their Home Report in the last six months,
        budget 12% over for yours. If you really love the property, add 2% to give yourself a
        fighting chance.
      </p>

      <h2>The closing date</h2>
      <p>
        Once interest hits a critical level, the seller's solicitor sets a closing date — usually
        a week or two away. All interested buyers submit a sealed bid through their solicitor by
        the deadline. The seller picks the highest (or sometimes the cleanest — a slightly lower
        offer with no conditions and a flexible date can win over a higher offer with strings).
      </p>
      <p>
        You don't get a second chance. Bid the maximum you can comfortably afford, with all the
        cash and mortgage in place — not the minimum you think might win.
      </p>

      <h2>How to win without overpaying</h2>
      <ul>
        <li><strong>Be flexible on date of entry</strong> — sellers love a buyer who can settle when it suits them.</li>
        <li><strong>Drop conditions where you can</strong> — "subject to mortgage approval" is fine if you have a DIP, but avoid "subject to selling our flat" if competitors are chain-free.</li>
        <li><strong>Write a personal note</strong> — sometimes makes a difference, especially with retiring sellers or family homes.</li>
        <li><strong>Don't anchor on the asking price</strong> — anchor on the Home Report valuation plus your researched regional premium.</li>
        <li><strong>Set a hard ceiling and don't break it</strong> — the next property along is rarely worth £20k more than your limit.</li>
      </ul>

      <h2>What if you bid below valuation and win?</h2>
      <p>
        Rare, but it happens — especially in Aberdeen and the Borders. You still have to pay LBTT
        on the actual purchase price, and you're often well within your budget. Sometimes the best
        properties to target are those that have already missed one closing date and are sitting on
        the market for a couple of months.
      </p>
    </GuideLayout>
  );
}
