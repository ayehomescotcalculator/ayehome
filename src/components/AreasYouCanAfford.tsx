import { useState } from "react";
import {
  ExternalLink, MapPin, GraduationCap, Shield, ChevronDown, ChevronUp,
  Train, Home, Star, TrendingUp, ArrowRight, Loader2, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/mortgage";
import {
  getAffordableAreas,
  getBudgetComparison,
  getRightmoveUrl,
  getSIMDBand,
  getSIMDColor,
  getSchoolColor,
  getSchoolLabel,
  getLifeScore,
  getBestCommute,
  getPropertyForBudget,
  type ScottishArea,
} from "@/lib/scottish-areas";

interface AreasYouCanAffordProps {
  maxBudget: number;
  regionKey?: string;
}

/* ─── Sub-components ─── */

function LifeScoreBadge({ score }: { score: number }) {
  const color = score >= 8 ? "bg-emerald-100 text-emerald-700" :
    score >= 6 ? "bg-green-100 text-green-700" :
    score >= 4 ? "bg-yellow-100 text-yellow-700" : "bg-orange-100 text-orange-700";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${color}`}>
      <Star className="h-3 w-3" /> {score}/10
    </span>
  );
}

function SIMDBar({ percentile }: { percentile: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${percentile}%`,
            background: percentile >= 80 ? "hsl(var(--primary))"
              : percentile >= 60 ? "#22c55e"
              : percentile >= 40 ? "#eab308"
              : percentile >= 20 ? "#f97316" : "#ef4444",
          }}
        />
      </div>
      <span className="text-xs font-medium text-muted-foreground w-8 text-right">{percentile}%</span>
    </div>
  );
}

function AreaCard({ area, maxBudget, rank }: { area: ScottishArea; maxBudget: number; rank: number }) {
  const [expanded, setExpanded] = useState(false);
  const [listings, setListings] = useState<any[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const lifeScore = getLifeScore(area);
  const margin = maxBudget - area.avgPrice;
  const marginPct = Math.round((margin / maxBudget) * 100);
  const bestCommute = getBestCommute(area);
  const propertyType = getPropertyForBudget(area, maxBudget);

  return (
    <div className="border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-colors">
      {/* Header row */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            {rank <= 3 && (
              <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                {rank}
              </div>
            )}
            <div>
              <h4 className="font-heading font-semibold text-foreground">{area.name}</h4>
              <p className="text-xs text-muted-foreground">{area.council}</p>
            </div>
          </div>
          <div className="text-right">
            <LifeScoreBadge score={lifeScore} />
          </div>
        </div>

        {/* Key metrics row */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-muted rounded-lg p-2">
            <p className="text-xs text-muted-foreground">Avg price</p>
            <p className="font-heading font-bold text-sm text-foreground">{formatCurrency(area.avgPrice)}</p>
          </div>
          <div className="bg-muted rounded-lg p-2">
            <p className="text-xs text-muted-foreground">Your £ buys</p>
            <p className="font-heading font-bold text-sm text-foreground">{propertyType}</p>
          </div>
          <div className="bg-muted rounded-lg p-2">
            <p className="text-xs text-muted-foreground">Headroom</p>
            <p className="font-heading font-bold text-sm text-foreground">{marginPct}%</p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="flex flex-wrap gap-2">
          {bestCommute && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
              <Train className="h-3 w-3" /> {bestCommute.minutes} min to {bestCommute.destination}
            </span>
          )}
          <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-muted ${getSchoolColor(area.schoolRating)}`}>
            <GraduationCap className="h-3 w-3" /> Schools: {getSchoolLabel(area.schoolRating)}
          </span>
          <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-muted ${getSIMDColor(area.simdPercentile)}`}>
            <Shield className="h-3 w-3" /> {getSIMDBand(area.simdPercentile)}
          </span>
        </div>

        {/* Highlights */}
        <div className="flex flex-wrap gap-1.5">
          {area.highlights.map((h) => (
            <span key={h} className="text-[10px] bg-primary/5 text-primary px-2 py-0.5 rounded-full">{h}</span>
          ))}
        </div>
      </div>

      {/* Expandable detail */}
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <CollapsibleTrigger className="w-full flex items-center justify-center gap-1 py-2 text-xs text-muted-foreground hover:text-foreground border-t border-border bg-muted/30 transition-colors">
          {expanded ? "Less detail" : "More detail"} <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        <CollapsibleContent className="px-4 pb-4 pt-2 space-y-3 border-t border-border">
          {/* SIMD breakdown */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-foreground">Area quality breakdown</p>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">SIMD deprivation</span>
                <span className="font-medium">{area.simdPercentile}th percentile</span>
              </div>
              <SIMDBar percentile={area.simdPercentile} />
              {area.crimeScore && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Safety</span>
                  <span className="font-medium">{area.crimeScore}/10</span>
                </div>
              )}
              {area.greenScore && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Green space</span>
                  <span className="font-medium">{area.greenScore}/10</span>
                </div>
              )}
              {area.transportScore && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Transport</span>
                  <span className="font-medium">{area.transportScore}/10</span>
                </div>
              )}
            </div>
          </div>

          {/* All commute info */}
          {area.commute.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-foreground">Commute times</p>
              {area.commute.map((c, i) => (
                <div key={i} className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{c.destination}</span>
                  <span className="font-medium text-foreground">{c.minutes} min ({c.mode})</span>
                </div>
              ))}
            </div>
          )}

          {/* Property bands */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-foreground">What your money buys here</p>
            {area.propertyBands.map((band, i) => (
              <div key={i} className={`flex items-center justify-between text-xs ${maxBudget >= band.maxPrice ? "text-foreground" : "text-muted-foreground"}`}>
                <span>{band.typicalProperty}</span>
                <span className="font-medium">{formatCurrency(band.maxPrice)}</span>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Live listings */}
      {listings.length > 0 && (
        <div className="px-4 pb-3 space-y-2 border-t border-border pt-3">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <p className="text-xs font-medium text-foreground">Live listings from Rightmove</p>
          </div>
          {listings.map((l: any, i: number) => (
            <a key={i} href={l.url || getRightmoveUrl(maxBudget, area.rightmoveLocationId)} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors">
              <div>
                <p className="text-xs font-medium text-foreground">{l.title || "Property"}</p>
                {l.address && <p className="text-[10px] text-muted-foreground">{l.address}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-primary">{l.price}</p>
                {l.beds && <p className="text-[10px] text-muted-foreground">{l.beds}</p>}
              </div>
            </a>
          ))}
        </div>
      )}
      {listingsError && (
        <p className="text-[10px] text-muted-foreground text-center px-4 pb-2">{listingsError}</p>
      )}

      {/* CTA row */}
      <div className="flex border-t border-border">
        <button
          onClick={async () => {
            if (listings.length > 0) return;
            setLoadingListings(true);
            setListingsError(null);
            try {
              const { data, error } = await supabase.functions.invoke('rightmove-scrape', {
                body: { locationId: area.rightmoveLocationId, maxPrice: maxBudget, areaName: area.name },
              });
              if (error || !data?.success) {
                setListingsError("Couldn't load listings — try the Rightmove link below.");
              } else {
                setListings(data.listings || []);
                if ((data.listings || []).length === 0) {
                  setListingsError("No listings found right now — try the full Rightmove search.");
                } else {
                  setExpanded(true); // Expand to show the loaded listings
                }
              }
            } catch {
              setListingsError("Couldn't load listings — try the Rightmove link below.");
            } finally {
              setLoadingListings(false);
            }
          }}
          disabled={loadingListings || listings.length > 0}
          className="flex-1 flex items-center justify-center gap-2 py-3 text-primary font-medium text-sm hover:bg-primary/5 transition-colors disabled:opacity-50"
        >
          {loadingListings ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…</> : listings.length > 0 ? "Listings loaded ✓" : <><Sparkles className="h-3.5 w-3.5" /> Load live listings</>}
        </button>
        <a href={getRightmoveUrl(maxBudget, area.rightmoveLocationId)} target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 px-4 py-3 text-muted-foreground font-medium text-sm hover:bg-muted transition-colors border-l border-border">
          Rightmove <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

/* ─── Budget Comparison Section ─── */

function BudgetComparison({ budget, regionKey }: { budget: number; regionKey?: string }) {
  const comparisons = getBudgetComparison(budget, regionKey);
  if (comparisons.length < 2) return null;

  // Find the cheapest and most expensive to show the contrast
  const sorted = [...comparisons].sort((a, b) => a.area.avgPrice - b.area.avgPrice);
  const cheapest = sorted[0];
  const priciest = sorted[sorted.length - 1];
  const spaceDiff = Math.round(((priciest.area.avgPrice - cheapest.area.avgPrice) / priciest.area.avgPrice) * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-primary" />
        <h3 className="font-heading font-semibold text-sm text-foreground">Where your budget goes furthest</h3>
      </div>

      {spaceDiff > 15 && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-center">
          <p className="text-sm text-foreground">
            Your <strong>{formatCurrency(budget)}</strong> budget buys <strong>{spaceDiff}% more space</strong> in{" "}
            <strong>{cheapest.area.name}</strong> than {priciest.area.name}
          </p>
        </div>
      )}

      <div className="grid gap-2">
        {comparisons.slice(0, 5).map(({ area, property, lifeScore }) => (
          <a
            key={area.name}
            href={getRightmoveUrl(budget, area.rightmoveLocationId)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <LifeScoreBadge score={lifeScore} />
              </div>
              <div>
                <p className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">{area.name}</p>
                <p className="text-xs text-muted-foreground">{area.council}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-heading font-bold text-sm text-foreground flex items-center gap-1">
                <Home className="h-3 w-3 text-muted-foreground" /> {property}
              </p>
              <p className="text-xs text-muted-foreground">avg {formatCurrency(area.avgPrice)}</p>
              <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors ml-auto mt-0.5" />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Component ─── */

export function AreasYouCanAfford({ maxBudget, regionKey }: AreasYouCanAffordProps) {
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const allAreas = getAffordableAreas(maxBudget, 20, regionKey);
  const displayAreas = showAll ? allAreas : allAreas.slice(0, 5);

  if (allAreas.length === 0) return null;

  const searchCap = Math.round((maxBudget - 15000) / 5000) * 5000;

  return (
    <div className="space-y-6">
      {/* Budget comparison — always visible */}
      <BudgetComparison budget={maxBudget} regionKey={regionKey} />

      {/* Area explorer */}
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <CollapsibleTrigger className="w-full flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
          <div className="bg-primary/10 rounded-lg p-2 text-primary">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-heading font-semibold text-foreground">Best areas for your budget</p>
            <p className="text-xs text-muted-foreground">{allAreas.length} areas ranked by life quality, schools & commute</p>
          </div>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3 space-y-4">
          <p className="text-sm text-muted-foreground">
            Areas ranked by composite <strong className="text-foreground">life quality score</strong> (SIMD, schools, safety, transport, green space).
            Rightmove links capped at <strong className="text-foreground">{formatCurrency(searchCap)}</strong> to account for offers over.
          </p>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground bg-muted rounded-lg p-3">
            <div className="flex items-center gap-1.5">
              <Star className="h-3 w-3 text-primary" />
              <span><strong>Life score</strong>: Composite quality rating</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Shield className="h-3 w-3" />
              <span><strong>SIMD</strong>: Scottish deprivation index</span>
            </div>
            <div className="flex items-center gap-1.5">
              <GraduationCap className="h-3 w-3" />
              <span><strong>Schools</strong>: Performance rating</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Train className="h-3 w-3" />
              <span><strong>Commute</strong>: To nearest city</span>
            </div>
          </div>

          {/* Area cards */}
          <div className="space-y-3">
            {displayAreas.map((area, i) => (
              <AreaCard key={area.name} area={area} maxBudget={maxBudget} rank={i + 1} />
            ))}
          </div>

          {allAreas.length > 5 && (
            <Button variant="outline" className="w-full rounded-xl" onClick={() => {
              setShowAll(!showAll);
              if (showAll) setExpanded(false); // Collapse main section when showing less
            }}>
              {showAll ? (
                <>Show less <ChevronUp className="h-4 w-4 ml-1" /></>
              ) : (
                <>Show {allAreas.length - 5} more areas <ChevronDown className="h-4 w-4 ml-1" /></>
              )}
            </Button>
          )}

          <p className="text-[10px] text-muted-foreground text-center">
            Life scores derived from SIMD 2020v2, school performance, crime rates, transport links, and green space data.
            Prices from Registers of Scotland 2024/25. Always do your own research.
          </p>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
