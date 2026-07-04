import { formatCurrency } from "@/lib/mortgage";
import { ScottishRegion, getRightmoveSearchUrl, getS1HomesSearchUrl, roundUpTo5k } from "@/lib/scottish-regions";
import { ExternalLink } from "lucide-react";

interface AffiliateLinksProps {
  maxProperty: number;
  region: ScottishRegion;
}

export function AffiliateLinks({ maxProperty, region }: AffiliateLinksProps) {
  const cap = roundUpTo5k(maxProperty);

  const LINKS = [
    {
      name: "Search Rightmove",
      url: getRightmoveSearchUrl(region, maxProperty),
      desc: "UK's largest property portal",
      color: "bg-[#00DEB6]/10 text-[#00856A]",
    },
    {
      name: "Search S1Homes",
      url: getS1HomesSearchUrl(region, maxProperty),
      desc: "Scotland's property portal",
      color: "bg-primary/10 text-primary",
    },
    {
      name: "MoneySupermarket",
      url: "https://www.moneysupermarket.com/mortgages/",
      desc: "Compare mortgage deals",
      color: "bg-highlight/10 text-highlight",
    },
    {
      name: "Bank of Scotland",
      url: "https://www.bankofscotland.co.uk/mortgages/",
      desc: "Scotland's bank",
      color: "bg-[#002B5C]/10 text-[#002B5C]",
    },
  ];

  return (
    <div className="space-y-3">
      <h3 className="font-heading font-semibold text-sm">Homes you could realistically buy</h3>
      <p className="text-xs text-muted-foreground">
        Searching up to {formatCurrency(cap)} in {region.label}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {LINKS.map((link) => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center gap-2 p-3 rounded-xl border border-border hover:shadow-sm transition-all ${link.color}`}
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{link.name}</p>
              <p className="text-xs opacity-70 truncate">{link.desc}</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 flex-shrink-0 opacity-50" />
          </a>
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground">
        AyeHome may earn a referral fee from some links. This doesn't affect the deals you see.
      </p>
    </div>
  );
}
