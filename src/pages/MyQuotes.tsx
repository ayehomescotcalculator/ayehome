import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { loadQuotes, deleteQuote } from "@/lib/quotes";
import { formatCurrency, calculateLTV } from "@/lib/mortgage";
import { Home, Trash2, ArrowLeft, ChevronDown, ChevronUp, Briefcase, PiggyBank, Building2, CalendarDays, Percent, Receipt, Wallet, ShieldCheck } from "lucide-react";
import { AffiliateLinks } from "@/components/AffiliateLinks";
import { getRegionByKey } from "@/lib/scottish-regions";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface Quote {
  id: string;
  buyer_type: string;
  comfort_level: string;
  max_property: number;
  monthly_payment: number;
  deposit: number;
  lbtt: number;
  salary1: number;
  salary2: number;
  applicants: number;
  monthly_take_home: number;
  cash_buffer: number;
  created_at: string;
}

export default function MyQuotes() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    // Wait for auth to resolve — otherwise we redirect a signed-in user
    // before their session has loaded from storage.
    if (authLoading) return;
    if (!user) { navigate("/auth"); return; }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    loadQuotes()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setLoadError(error.message || "Could not load your saved quotes.");
          setQuotes([]);
        } else {
          setQuotes((data as Quote[]) || []);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || "Could not load your saved quotes.");
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user, authLoading, navigate]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteQuote(id);
    setQuotes((q) => q.filter((x) => x.id !== id));
    toast({ title: "Quote deleted" });
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const calcMortgage = (q: Quote) => q.max_property - q.deposit;
  const calcLtv = (q: Quote) => Math.round(calculateLTV(calcMortgage(q), q.max_property));
  const calcDepositPct = (q: Quote) => Math.round((q.deposit / q.max_property) * 100);
  const calcPaymentRatio = (q: Quote) => q.monthly_take_home > 0 ? Math.round((q.monthly_payment / q.monthly_take_home) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>My saved quotes – AyeHome</title>
        <meta name="description" content="Your saved Scottish mortgage affordability quotes — revisit budgets, monthly payments and LBTT figures." />
        <link rel="canonical" href="https://ayehome.app/quotes" />
        <meta property="og:title" content="My saved quotes – AyeHome" />
        <meta property="og:description" content="Revisit your saved Scottish mortgage affordability quotes." />
        <meta property="og:url" content="https://ayehome.app/quotes" />
        <meta property="og:type" content="website" />
      </Helmet>
      <header className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Home className="h-6 w-6 text-primary" />
            <span className="font-heading font-bold text-lg text-foreground">AyeHome</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Calculator
          </Button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
        <h1 className="text-2xl font-heading font-bold text-foreground mb-6">My Saved Quotes</h1>

        {loading || authLoading ? (
          <p className="text-muted-foreground">Loading your saved quotes…</p>
        ) : loadError ? (
          <Card>
            <CardContent className="p-8 text-center space-y-3">
              <p className="text-destructive font-medium">Couldn't load your saved quotes.</p>
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button className="rounded-xl" onClick={() => window.location.reload()}>Try again</Button>
            </CardContent>
          </Card>
        ) : quotes.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">No saved quotes yet. Complete the calculator and save your results!</p>
              <Button className="mt-4 rounded-xl" onClick={() => navigate("/")}>Start calculating</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {quotes.map((q) => {
              const isExpanded = expandedId === q.id;
              const mortgage = calcMortgage(q);
              const ltv = calcLtv(q);
              const depositPct = calcDepositPct(q);
              const paymentRatio = calcPaymentRatio(q);

              return (
                <Card key={q.id} className="overflow-hidden transition-shadow hover:shadow-md">
                  {/* Summary row — always visible */}
                  <button
                    onClick={() => toggleExpand(q.id)}
                    className="w-full text-left"
                  >
                    <CardContent className="p-4 sm:p-5 flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-heading font-bold text-lg text-foreground">{formatCurrency(q.max_property)}</p>
                        <p className="text-sm text-muted-foreground">
                          {q.comfort_level} · {formatCurrency(Math.round(q.monthly_payment))}/mo · {q.buyer_type}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(q.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-3">
                        <Button variant="ghost" size="icon" onClick={(e) => handleDelete(q.id, e)}>
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                        {isExpanded ? (
                          <ChevronUp className="h-5 w-5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                    </CardContent>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="border-t border-border bg-muted/30 px-3 sm:px-5 pb-4 sm:pb-5 pt-3 sm:pt-4 space-y-4">
                      {/* Key numbers grid */}
                      <div className="grid grid-cols-2 gap-3">
                        <DetailItem icon={<Building2 className="h-4 w-4" />} label="Home Report value" value={formatCurrency(q.max_property)} />
                        <DetailItem icon={<PiggyBank className="h-4 w-4" />} label="Deposit" value={`${formatCurrency(q.deposit)} (${depositPct}%)`} />
                        <DetailItem icon={<Wallet className="h-4 w-4" />} label="Mortgage" value={formatCurrency(mortgage)} />
                        <DetailItem icon={<Percent className="h-4 w-4" />} label="LTV" value={`${ltv}%`} />
                        <DetailItem icon={<CalendarDays className="h-4 w-4" />} label="Monthly payment" value={`${formatCurrency(Math.round(q.monthly_payment))}/mo`} />
                        <DetailItem icon={<Receipt className="h-4 w-4" />} label="LBTT" value={formatCurrency(q.lbtt)} />
                        <DetailItem icon={<ShieldCheck className="h-4 w-4" />} label="Cash left after buying" value={formatCurrency(q.cash_buffer)} />
                        <DetailItem icon={<Briefcase className="h-4 w-4" />} label="Combined income" value={
                          q.applicants > 1
                            ? `${formatCurrency(q.salary1 + q.salary2)} (${formatCurrency(q.salary1)} + ${formatCurrency(q.salary2)})`
                            : formatCurrency(q.salary1)
                        } />

                      </div>

                      {/* Quick indicators */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="inline-flex items-center rounded-full bg-primary/10 text-primary text-xs font-medium px-2.5 py-1">
                          {q.buyer_type}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-primary/10 text-primary text-xs font-medium px-2.5 py-1">
                          {q.comfort_level}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-muted text-muted-foreground text-xs font-medium px-2.5 py-1">
                          {paymentRatio}% of take-home
                        </span>
                        <span className="inline-flex items-center rounded-full bg-muted text-muted-foreground text-xs font-medium px-2.5 py-1">
                          Take-home {formatCurrency(q.monthly_take_home)}/mo
                        </span>
                      </div>

                      {/* Next steps */}
                      <div className="border-t border-border pt-4 space-y-3">
                        <p className="text-xs font-semibold text-foreground">Next steps</p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Button
                            className="rounded-xl flex-1"
                            onClick={(e) => { e.stopPropagation(); navigate("/?broker=1"); }}
                          >
                            Get a Decision in Principle
                          </Button>

                          <Button
                            variant="outline"
                            className="rounded-xl flex-1"
                            onClick={(e) => { e.stopPropagation(); navigate("/"); }}
                          >
                            Adjust this plan
                          </Button>
                        </div>
                        {/* AffiliateLinks hidden for now — kept for future development */}
                        {/* <AffiliateLinks maxProperty={q.max_property} region={getRegionByKey("custom")} /> */}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function DetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold text-foreground truncate">{value}</p>
      </div>
    </div>
  );
}
