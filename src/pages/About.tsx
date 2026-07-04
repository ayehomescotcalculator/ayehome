import { SiteLayout } from "@/components/SiteLayout";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const About = () => (
  <SiteLayout
    title="About AyeHome – Independent Scottish Mortgage Calculator"
    description="Learn who built AyeHome and why. An independent Scottish-focused mortgage affordability tool with no lender ties and no inflated headline numbers."
  >
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 prose prose-lg max-w-none">
      <h1 className="font-heading text-4xl font-bold text-foreground mb-6">About AyeHome</h1>

      <p className="text-foreground text-lg leading-relaxed">
        AyeHome is an independent Scottish mortgage affordability tool. We built it because every
        other "how much can I borrow?" calculator on the internet is wrong for Scotland — they assume
        Stamp Duty instead of LBTT, ignore the offers-over bidding system, and treat your deposit as
        if every pound of it goes toward the property purchase price. None of that is true here.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-10 mb-4">Our mission</h2>
      <p className="text-foreground leading-relaxed">
        Make it impossible for a buyer in Scotland to walk into the housing market with the wrong
        number in their head. Whether you're a first-time buyer in Glasgow trying to scrape together
        a deposit, a couple in Edinburgh wondering whether to overbid by 10% or 20%, or someone
        moving home in Aberdeen with equity to roll forward — the budget you have in your head should
        match the budget you can actually win at a closing date.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-10 mb-4">Who's behind it</h2>
      <p className="text-foreground leading-relaxed">
        AyeHome is built and maintained by a small team based in Scotland with backgrounds in
        software, mortgage broking, and Scottish conveyancing. We're not a bank. We're not a lender.
        We don't sell your data. The site is funded by a small referral fee if you choose to use one
        of the regulated mortgage brokers we link to — that's it.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-10 mb-4">How we make money</h2>
      <p className="text-foreground leading-relaxed">
        Three things keep AyeHome free for users:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-foreground">
        <li>
          <strong>Display advertising</strong> through Google AdSense. The ads are contextually
          relevant — mortgage lenders, brokers, conveyancers, estate agents.
        </li>
        <li>
          <strong>Broker referrals</strong> if you tick the box to speak to a regulated adviser.
          The fee is paid by the broker firm, not by you, and it never affects the deals you're
          offered.
        </li>
        <li>
          <strong>Property portal affiliate links</strong> on the results page. If you click through
          to Rightmove or S1Homes from our search links and end up buying, we may get a small fee.
        </li>
      </ul>
      <p className="text-foreground leading-relaxed">
        None of this affects the calculator output. The number you see is the number our affordability
        engine produces from your inputs — there's no commercial reason to inflate or deflate it, and
        we'd lose all credibility if we did.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-10 mb-4">Editorial policy</h2>
      <p className="text-foreground leading-relaxed">
        Every guide on this site is written by humans who've actually bought property in Scotland.
        We update LBTT bands the day Revenue Scotland announces changes, refresh regional overbid
        data quarterly using ESPC and Registers of Scotland figures, and review every page at least
        twice a year. If you spot something out of date,{" "}
        <Link to="/contact" className="text-primary hover:underline">tell us</Link> and we'll fix it.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-10 mb-4">What we are not</h2>
      <p className="text-foreground leading-relaxed">
        AyeHome is not a mortgage lender, not an FCA-regulated mortgage adviser, and not a substitute
        for one. The numbers we produce are estimates designed to give you a realistic ballpark. Your
        actual mortgage offer will depend on the lender's full underwriting — credit score,
        employment type, source of deposit, and the Home Report valuation of the specific property.
        Always get a formal Decision in Principle before making an offer.
      </p>

      <div className="bg-card border border-border rounded-lg p-6 mt-10 not-prose">
        <h3 className="font-heading text-xl font-semibold text-foreground mb-2">
          Try it for yourself
        </h3>
        <p className="text-foreground mb-4">
          Three minutes, no signup, no data harvesting.
        </p>
        <Button asChild>
          <Link to="/calculator">Open the calculator</Link>
        </Button>
      </div>
    </article>
  </SiteLayout>
);

export default About;
