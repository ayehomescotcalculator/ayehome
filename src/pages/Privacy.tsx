import { Home, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Helmet } from "react-helmet-async";

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Privacy policy – AyeHome</title>
        <meta name="description" content="How AyeHome handles your data: in-browser calculations, optional saved quotes, and broker contact opt-in." />
        <link rel="canonical" href="https://ayehome.app/privacy" />
        <meta property="og:title" content="Privacy policy – AyeHome" />
        <meta property="og:description" content="How AyeHome handles your data." />
        <meta property="og:url" content="https://ayehome.app/privacy" />
        <meta property="og:type" content="website" />
      </Helmet>
      <header className="border-b border-border bg-card">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
            <Home className="h-6 w-6 text-primary" />
            <span className="font-heading font-bold text-lg text-foreground">AyeHome</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Button variant="ghost" className="mb-6" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <div className="prose prose-sm max-w-none space-y-6">
          <h1 className="text-3xl font-heading font-bold text-foreground">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: April 2026</p>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">What we collect</h2>
          <p className="text-muted-foreground">
            AyeHome collects only the information you choose to provide. All affordability calculations happen
            in your browser — we don't see your income, savings, or property details unless you submit them
            via the "Save my results" or "Speak to a broker" forms.
          </p>
          <p className="text-muted-foreground">
            When you save your results, we collect your name and email address so we can send you a summary.
            When you request broker contact, we also collect your phone number and any additional details you provide.
          </p>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">How we use your data</h2>
          <ul className="list-disc pl-5 text-muted-foreground space-y-1">
            <li>To send you a summary of your affordability results (if you request it)</li>
            <li>To connect you with a regulated mortgage broker (only if you explicitly consent)</li>
            <li>To improve our service and fix bugs</li>
          </ul>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">Sharing your details</h2>
          <p className="text-muted-foreground">
            We will <strong>never</strong> share your details with a broker unless you explicitly tick the consent
            checkbox and submit the broker form. Saving your results does not share anything with third parties.
          </p>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">Data storage</h2>
          <p className="text-muted-foreground">
            Your data is stored securely and encrypted. We retain broker enquiry data for up to 12 months
            to support any ongoing mortgage application. You can request deletion at any time by emailing us.
          </p>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">Your rights</h2>
          <p className="text-muted-foreground">
            Under UK GDPR, you have the right to access, correct, or delete your personal data.
            You can also withdraw consent at any time. Contact us at{" "}
            <a href="mailto:therewatchapp@gmail.com" className="text-primary hover:underline">therewatchapp@gmail.com</a>.
          </p>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">Cookies</h2>
          <p className="text-muted-foreground">
            AyeHome uses minimal cookies for session management only. We don't use advertising
            or third-party tracking cookies.
          </p>

          <h2 className="text-xl font-heading font-semibold text-foreground mt-8">Referral fees</h2>
          <p className="text-muted-foreground">
            AyeHome may earn a referral fee if you connect with a mortgage adviser through our platform.
            This does not affect the deals or advice you receive.
          </p>
        </div>
      </main>
    </div>
  );
};

export default Privacy;
