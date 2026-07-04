import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { SiteLayout } from "@/components/SiteLayout";

import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Calculator } from "lucide-react";

interface GuideLayoutProps {
  title: string;
  description: string;
  intro: string;
  children: ReactNode;
  related?: { to: string; label: string }[];
}

export function GuideLayout({ title, description, intro, children, related = [] }: GuideLayoutProps) {
  return (
    <SiteLayout title={`${title} – AyeHome`} description={description}>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          description,
          author: { "@type": "Organization", name: "AyeHome" },
          publisher: { "@type": "Organization", name: "AyeHome" },
        })}</script>
      </Helmet>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <Link
          to="/guides"
          className="inline-flex items-center text-sm text-primary hover:underline mb-6"
        >
          <ArrowLeft className="h-3 w-3 mr-1" /> All guides
        </Link>

        <h1 className="font-heading text-4xl sm:text-5xl font-bold text-foreground mb-4">
          {title}
        </h1>
        <p className="text-foreground text-lg leading-relaxed mb-8">{intro}</p>

        <div className="prose prose-lg max-w-none text-foreground [&_h2]:font-heading [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mt-10 [&_h2]:mb-3 [&_h3]:font-heading [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:text-foreground [&_p]:leading-relaxed [&_p]:mb-4 [&_li]:text-foreground [&_strong]:text-foreground [&_a]:text-primary hover:[&_a]:underline">
          {children}
        </div>

        <div className="mt-12 bg-primary/5 border border-primary/20 rounded-lg p-6 text-center">
          <Calculator className="h-8 w-8 text-primary mx-auto mb-3" />
          <h3 className="font-heading text-xl font-semibold text-foreground mb-2">
            Run your numbers
          </h3>
          <p className="text-foreground mb-4">
            Use the AyeHome calculator to see your real Scottish property budget — under 3 minutes.
          </p>
          <Button asChild>
            <Link to="/calculator">
              Open the calculator <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {related.length > 0 && (
          <div className="mt-10">
            <h3 className="font-heading text-lg font-semibold text-foreground mb-3">
              Related guides
            </h3>
            <ul className="grid sm:grid-cols-2 gap-2">
              {related.map((r) => (
                <li key={r.to}>
                  <Link
                    to={r.to}
                    className="block p-3 rounded-md border border-border hover:border-primary/40 hover:bg-card transition text-foreground"
                  >
                    {r.label} <ArrowRight className="inline h-3 w-3 ml-1" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </SiteLayout>
  );
}
