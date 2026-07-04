import { ArrowUpRight, Search, Phone, FileCheck, TrendingUp, Calendar, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/mortgage";
import { runExplore, DEFAULT_RATE, DEFAULT_TERM, type BuyerType } from "@/lib/affordability-engine";
import { ScottishRegion, getRightmoveSearchUrl } from "@/lib/scottish-regions";
import { Link } from "react-router-dom";

interface SideRailsProps {
  side: "left" | "right";
  visible: boolean;
  maxProperty: number;
  monthlyPayment: number;
  cashRemaining: number;
  availableCash: number;
  region: ScottishRegion;
  buyerType: BuyerType;
  currentDepositPct: number;
  currentRate: number;
  currentTerm: number;
  overbidPct: number;
  onSpeakToBroker: () => void;
  zone?: "comfortable" | "tight" | "stretched";
}

interface RailCard {
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  icon: React.ReactNode;
  href?: string;
  to?: string;
  onClick?: () => void;
}

function CardItem({ card }: { card: RailCard }) {
  const inner = (
    <Card className="p-4 hover:border-primary/40 hover:shadow-sm transition-all bg-card cursor-pointer group">
      <div className="flex items-center gap-1.5 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="text-primary">{card.icon}</span>
        {card.eyebrow}
      </div>
      <h3 className="font-heading font-semibold text-sm text-foreground leading-tight">
        {card.title}
      </h3>
      <p className="text-xs text-muted-foreground mt-1.5 leading-snug">{card.body}</p>
      <div className="mt-3 flex items-center gap-1 text-xs font-medium text-primary group-hover:gap-1.5 transition-all">
        {card.cta}
        <ArrowUpRight className="h-3 w-3" />
      </div>
    </Card>
  );

  if (card.href) {
    return <a href={card.href} target="_blank" rel="noopener noreferrer">{inner}</a>;
  }
  if (card.to) {
    return <Link to={card.to}>{inner}</Link>;
  }
  return <button onClick={card.onClick} className="text-left w-full">{inner}</button>;
}

export function SideRails(props: SideRailsProps) {
  if (!props.visible) return null;

  const {
    maxProperty, monthlyPayment, cashRemaining, availableCash, region,
    buyerType, currentDepositPct, currentRate, currentTerm, overbidPct,
    onSpeakToBroker, zone,
  } = props;

  // Uplift: +5% deposit (more cash assumed available proportionally)
  const upliftHr = Math.round(maxProperty * 1.1);
  const upliftDelta = Math.max(0, upliftHr - maxProperty);

  // Lower payment: extend term by 5 years (cap 35)
  const longerTerm = Math.min(35, (currentTerm || DEFAULT_TERM) + 5);
  const longerExplore = runExplore({
    homeReport: maxProperty,
    depositPct: currentDepositPct || 5,
    overbidPct,
    rate: currentRate || DEFAULT_RATE,
    term: longerTerm,
    savings: availableCash,
    buyerType,
  });
  const monthlySaving = Math.max(0, Math.round(monthlyPayment - longerExplore.monthlyPayment));

  const cashShortfall = cashRemaining < 0;

  // ── RAIL_PLACEMENTS — single config for monetisation swaps ──
  // Broker / DIP is the conversion-critical action, so it leads every rail.
  const leftCards: RailCard[] = [
    {
      eyebrow: "Recommended",
      title: "Get a Decision in Principle",
      body: "See what lenders are likely to approve before making offers.",
      cta: "Talk to a broker",
      icon: <FileCheck className="h-3 w-3" />,
      onClick: onSpeakToBroker,
    },
    {
      eyebrow: "Search",
      title: "See homes in your budget",
      body: `Up to ${formatCurrency(maxProperty)} in ${region.label}`,
      cta: "Search Rightmove",
      icon: <Search className="h-3 w-3" />,
      href: getRightmoveSearchUrl(region, maxProperty),
    },
  ];

  const rightCards: RailCard[] = [
    cashShortfall
      ? {
          eyebrow: "Unlock budget",
          title: `Need ${formatCurrency(Math.abs(cashRemaining))} more cash`,
          body: "A bigger deposit closes the gap and unlocks this price.",
          cta: "See how",
          icon: <AlertTriangle className="h-3 w-3" />,
          to: "/guides/deposit-strategies-scotland",
        }
      : zone === "stretched" || zone === "tight"
      ? {
          eyebrow: "Lifestyle check",
          title: zone === "stretched"
            ? "🔴 Stretched — ease the load"
            : "🟠 Tight — buy yourself room",
          body: "Buying below your comfortable buying power moves you toward 🟢 Comfortable lifestyle headroom.",
          cta: "Why this matters",
          icon: <TrendingUp className="h-3 w-3" />,
          to: "/guides/deposit-strategies-scotland",
        }
      : {
          eyebrow: "Improve your position",
          title: `+${formatCurrency(upliftDelta)} with a bigger deposit`,
          body: "Adding ~10% to your deposit lifts your max budget.",
          cta: "Deposit strategies",
          icon: <TrendingUp className="h-3 w-3" />,
          to: "/guides/deposit-strategies-scotland",
        },
    {
      eyebrow: "Lower payments",
      title: monthlySaving > 0
        ? `Save ${formatCurrency(monthlySaving)}/mo with a longer term`
        : "Adjust your mortgage term",
      body: `Stretching to ${longerTerm} years reduces monthly cost.`,
      cta: "Compare options",
      icon: <Calendar className="h-3 w-3" />,
      onClick: onSpeakToBroker,
    },
    {
      eyebrow: "Stay informed",
      title: "Avoid common buying mistakes",
      body: "What Scottish first-time buyers wish they knew sooner.",
      cta: "Read the guide",
      icon: <FileCheck className="h-3 w-3" />,
      to: "/guides/mortgage-affordability-mistakes",
    },
  ];

  const cards = props.side === "left" ? leftCards : rightCards;
  const heading = props.side === "left" ? "Next steps" : "Improve your position";

  return (
    <aside className="hidden min-[1200px]:flex flex-col gap-3 sticky top-20 self-start pt-4 w-[200px] shrink-0">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
        {heading}
      </div>
      {cards.map((c, i) => <CardItem key={i} card={c} />)}
    </aside>
  );
}
