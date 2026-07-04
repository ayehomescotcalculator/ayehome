import { Progress } from "@/components/ui/progress";
import { AlertTriangle, ShieldCheck, TrendingDown } from "lucide-react";
import { formatCurrency } from "@/lib/mortgage";

interface BrokerRealityCheckProps {
  monthlyPayment: number;
  totalCommitments: number;
  monthlyTakeHome: number;
  ltv: number;
  depositPct: number;
  cashAfter: number;
}

type DtiBand = {
  label: string;
  colorClass: string;
  meterColor: string;
  min: number;
  max: number;
};

const DTI_BANDS: DtiBand[] = [
  { label: "Very Safe", colorClass: "text-success", meterColor: "bg-[hsl(var(--dti-safe))]", min: 0, max: 30 },
  { label: "Comfortable", colorClass: "text-[hsl(var(--dti-comfortable))]", meterColor: "bg-[hsl(var(--dti-comfortable))]", min: 30, max: 40 },
  { label: "Stretch", colorClass: "text-[hsl(var(--dti-stretch))]", meterColor: "bg-[hsl(var(--dti-stretch))]", min: 40, max: 45 },
  { label: "High Risk", colorClass: "text-[hsl(var(--dti-high))]", meterColor: "bg-[hsl(var(--dti-high))]", min: 45, max: 50 },
  { label: "Likely Rejected", colorClass: "text-[hsl(var(--dti-reject))]", meterColor: "bg-[hsl(var(--dti-reject))]", min: 50, max: 100 },
];

function getDtiBand(dti: number): DtiBand {
  for (const band of DTI_BANDS) {
    if (dti < band.max) return band;
  }
  return DTI_BANDS[DTI_BANDS.length - 1];
}

/** Lender Confidence Score: 0–100 combining DTI, LTV, deposit, cash buffer */
export function calcLenderConfidence(dti: number, ltv: number, depositPct: number, cashAfter: number): number {
  // DTI score (40% weight) — lower is better
  const dtiScore = dti <= 30 ? 100 : dti <= 40 ? 80 : dti <= 45 ? 50 : dti <= 50 ? 20 : 0;

  // LTV score (25% weight) — lower is better
  const ltvScore = ltv <= 75 ? 100 : ltv <= 85 ? 80 : ltv <= 90 ? 60 : ltv <= 95 ? 30 : 0;

  // Deposit score (20% weight)
  const depScore = depositPct >= 20 ? 100 : depositPct >= 15 ? 80 : depositPct >= 10 ? 60 : depositPct >= 5 ? 30 : 0;

  // Cash buffer score (15% weight)
  const bufScore = cashAfter >= 10000 ? 100 : cashAfter >= 5000 ? 80 : cashAfter >= 3000 ? 50 : cashAfter >= 0 ? 20 : 0;

  return Math.round(dtiScore * 0.4 + ltvScore * 0.25 + depScore * 0.2 + bufScore * 0.15);
}

export function calculateDTI(monthlyPayment: number, totalCommitments: number, monthlyTakeHome: number): number {
  if (monthlyTakeHome <= 0) return 0;
  return ((monthlyPayment + totalCommitments) / monthlyTakeHome) * 100;
}

export function BrokerRealityCheck({
  monthlyPayment,
  totalCommitments,
  monthlyTakeHome,
  ltv,
  depositPct,
  cashAfter,
}: BrokerRealityCheckProps) {
  const dti = calculateDTI(monthlyPayment, totalCommitments, monthlyTakeHome);
  const band = getDtiBand(dti);
  const confidence = calcLenderConfidence(dti, ltv, depositPct, cashAfter);

  const confidenceLabel =
    confidence >= 75 ? "Strong" : confidence >= 50 ? "Fair" : confidence >= 25 ? "Weak" : "Poor";
  const confidenceColor =
    confidence >= 75
      ? "text-success"
      : confidence >= 50
        ? "text-[hsl(var(--dti-comfortable))]"
        : confidence >= 25
          ? "text-[hsl(var(--dti-stretch))]"
          : "text-[hsl(var(--dti-high))]";
  const confidenceBarColor =
    confidence >= 75
      ? "bg-[hsl(var(--dti-safe))]"
      : confidence >= 50
        ? "bg-[hsl(var(--dti-comfortable))]"
        : confidence >= 25
          ? "bg-[hsl(var(--dti-stretch))]"
          : "bg-[hsl(var(--dti-high))]";

  return (
    <div className="space-y-4">
      {/* DTI Meter */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            <h3 className="font-heading font-semibold text-sm text-foreground">Broker Reality Check</h3>
          </div>
          <span className={`text-sm font-bold ${band.colorClass}`}>{band.label}</span>
        </div>

        {/* Visual meter */}
        <div className="space-y-2">
          <div className="relative h-3 w-full rounded-full overflow-hidden bg-muted">
            {/* Gradient segments */}
            <div className="absolute inset-0 flex">
              <div className="h-full bg-[hsl(var(--dti-safe))]" style={{ width: "30%" }} />
              <div className="h-full bg-[hsl(var(--dti-comfortable))]" style={{ width: "10%" }} />
              <div className="h-full bg-[hsl(var(--dti-stretch))]" style={{ width: "5%" }} />
              <div className="h-full bg-[hsl(var(--dti-high))]" style={{ width: "5%" }} />
              <div className="h-full bg-[hsl(var(--dti-reject))]" style={{ width: "50%" }} />
            </div>
            {/* Pointer */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-foreground border-2 border-card shadow-md transition-all"
              style={{ left: `clamp(0%, ${dti}%, 98%)` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>0%</span>
            <span>30%</span>
            <span>40%</span>
            <span>45%</span>
            <span>50%+</span>
          </div>
        </div>

        {/* DTI breakdown */}
        <div className="bg-muted rounded-lg p-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Mortgage payment</span>
            <span className="font-medium text-foreground">{formatCurrency(Math.round(monthlyPayment))}/mo</span>
          </div>
          {totalCommitments > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">+ Commitments</span>
              <span className="font-medium text-foreground">{formatCurrency(totalCommitments)}/mo</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">÷ Net income</span>
            <span className="font-medium text-foreground">{formatCurrency(monthlyTakeHome)}/mo</span>
          </div>
          <div className="flex justify-between border-t border-border pt-1 mt-1">
            <span className="font-medium text-foreground">Debt-to-Income</span>
            <span className={`font-heading font-bold ${band.colorClass}`}>{dti.toFixed(1)}%</span>
          </div>
        </div>

        {/* Advice panel for high DTI */}
        {dti >= 45 && (
          <div className="bg-danger-light border border-danger-border rounded-lg p-3 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-danger mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Most lenders will struggle with this level of commitments
                </p>
                <ul className="text-xs text-muted-foreground mt-1 space-y-0.5 list-disc ml-4">
                  <li>Reduce monthly debts by {formatCurrency(Math.round((dti - 40) * monthlyTakeHome / 100))}/mo to reach "Comfortable"</li>
                  <li>Increase your deposit to lower the mortgage amount</li>
                  <li>Target a lower-priced property</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lender Confidence */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-muted-foreground" />
            <h3 className="font-heading font-semibold text-sm text-foreground">How lenders see you</h3>
          </div>
          <span className={`text-sm font-heading font-bold px-3 py-1 rounded-full ${
            confidence >= 75 ? "bg-success-light text-success" :
            confidence >= 50 ? "bg-[hsl(var(--dti-comfortable)/0.15)] text-[hsl(var(--dti-comfortable))]" :
            confidence >= 25 ? "bg-[hsl(var(--dti-stretch)/0.15)] text-[hsl(var(--dti-stretch))]" :
            "bg-[hsl(var(--dti-high)/0.15)] text-[hsl(var(--dti-high))]"
          }`}>{confidenceLabel}</span>
        </div>

        {/* 4-segment bar */}
        <div className="relative h-3 w-full rounded-full overflow-hidden bg-muted">
          <div className="absolute inset-0 flex">
            <div className="h-full bg-[hsl(var(--dti-high))]" style={{ width: "25%" }} />
            <div className="h-full bg-[hsl(var(--dti-stretch))]" style={{ width: "25%" }} />
            <div className="h-full bg-[hsl(var(--dti-comfortable))]" style={{ width: "25%" }} />
            <div className="h-full bg-[hsl(var(--dti-safe))]" style={{ width: "25%" }} />
          </div>
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-foreground border-2 border-card shadow-md transition-all"
            style={{ left: `clamp(2%, ${confidence}%, 98%)` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>Unlikely</span>
          <span>Possible</span>
          <span>Good chance</span>
          <span>Very likely</span>
        </div>

        <p className="text-xs text-muted-foreground">
          {confidence >= 75
            ? "Most lenders would likely approve this plan. Strong position."
            : confidence >= 50
              ? "Approved by many lenders, but you may not get the best rates. A broker can help."
              : confidence >= 25
                ? "Some lenders may approve, but expect tighter scrutiny. Consider improving one factor below."
                : "Most lenders would decline this. Focus on the suggestions below."}
        </p>

        {/* Factor breakdown */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            { label: "Debt-to-income", value: `${dti.toFixed(0)}%`, good: dti <= 40 },
            { label: "Loan-to-value", value: `${ltv.toFixed(0)}%`, good: ltv <= 90 },
            { label: "Deposit", value: `${depositPct.toFixed(0)}%`, good: depositPct >= 10 },
            { label: "Cash buffer", value: formatCurrency(Math.max(0, cashAfter)), good: cashAfter >= 3000 },
          ].map(f => (
            <div key={f.label} className="flex items-center gap-1.5">
              <span className={f.good ? "text-success" : "text-[hsl(var(--dti-stretch))]"}>{f.good ? "✓" : "!"}</span>
              <span className="text-muted-foreground">{f.label}</span>
              <span className="font-medium text-foreground ml-auto">{f.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
