import { SiteLayout } from "@/components/SiteLayout";

const Terms = () => (
  <SiteLayout
    title="Terms of Service – AyeHome"
    description="The terms of service for using AyeHome's Scottish mortgage affordability calculator and guides."
  >
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 prose prose-lg max-w-none">
      <h1 className="font-heading text-4xl font-bold text-foreground mb-2">Terms of Service</h1>
      <p className="text-sm text-foreground/70 mb-8">Last updated: April 2026</p>

      <p className="text-foreground leading-relaxed">
        These terms govern your use of AyeHome (ayehome.lovable.app). By using the site you agree to
        them. If you don't agree, please don't use the site.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">1. What AyeHome is</h2>
      <p className="text-foreground leading-relaxed">
        AyeHome is an information and calculation tool for buyers researching mortgages and property
        purchases in Scotland. Everything on this site — the calculator, the guides, the affiliate
        links — is provided for general informational purposes only. We are not a regulated mortgage
        adviser, lender, or solicitor.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">2. Not financial advice</h2>
      <p className="text-foreground leading-relaxed">
        Nothing on AyeHome constitutes financial, mortgage, legal, or tax advice. The numbers our
        calculator produces are estimates based on the inputs you provide and mainstream lender
        criteria — your actual mortgage offer will depend on the underwriter's full assessment,
        including credit history, employment type, source of deposit, and the surveyor's Home Report
        valuation. Always seek formal advice from an FCA-regulated mortgage broker before making a
        property offer or signing missives.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">3. Accuracy</h2>
      <p className="text-foreground leading-relaxed">
        We work hard to keep tax bands, lender criteria, and regional overbid figures up to date,
        but we make no warranty that every figure is current or correct. LBTT rates, lender stress
        rates, and market conditions change — sometimes mid-quarter. You use the calculator at your
        own risk, and you should always verify critical figures with your broker or solicitor before
        committing to anything.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">4. Your account</h2>
      <p className="text-foreground leading-relaxed">
        You don't need an account to use the calculator. If you create one to save quotes, you're
        responsible for keeping your password secure. Don't share your account, and tell us
        immediately if you suspect unauthorised access.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">5. Acceptable use</h2>
      <p className="text-foreground leading-relaxed">
        Don't use AyeHome to scrape data at scale, attempt to break, probe, or overload our
        infrastructure, impersonate other users, or submit false contact details to abuse the broker
        referral system. We reserve the right to block or remove accounts that breach this.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">6. Third-party links</h2>
      <p className="text-foreground leading-relaxed">
        AyeHome links out to property portals (Rightmove, S1Homes), lenders, and mortgage brokers.
        Some of those links are affiliate links — we may earn a fee if you act on them. We're not
        responsible for the content, accuracy, or terms of any third-party site you visit, and
        clicking an affiliate link doesn't change the price or terms you're offered.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">7. Liability</h2>
      <p className="text-foreground leading-relaxed">
        To the fullest extent permitted by law, AyeHome and its operators are not liable for any
        loss — financial or otherwise — arising from your use of, or reliance on, anything on this
        site. Buying a home is a major financial decision and you must take professional advice
        before acting.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">8. Changes</h2>
      <p className="text-foreground leading-relaxed">
        We may update these terms occasionally. The "last updated" date at the top of this page tells
        you when. Continued use of the site after a change means you accept the updated terms.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">9. Governing law</h2>
      <p className="text-foreground leading-relaxed">
        These terms are governed by the law of Scotland, and any dispute will be subject to the
        non-exclusive jurisdiction of the Scottish courts.
      </p>

      <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">10. Contact</h2>
      <p className="text-foreground leading-relaxed">
        Questions about these terms? Email{" "}
        <a href="mailto:therewatchapp@gmail.com" className="text-primary hover:underline">
          therewatchapp@gmail.com
        </a>
        .
      </p>
    </article>
  </SiteLayout>
);

export default Terms;
