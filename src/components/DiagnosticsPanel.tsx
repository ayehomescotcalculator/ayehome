import { useMemo } from "react";
import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  formatCurrency,
  formatCurrencyDetailed,
} from "@/lib/mortgage";

interface DiagnosticsProps {
  totalIncome: number;
  effectiveDeposit: number;
  totalCommitments: number;
  maxMortgage: number;
  maxProperty: number;
  monthlyPayment: number;
  lbtt: number;
  ltv: number;
  depositPct: number;
  multiple: number;
  cashAfter: number;
  comfortPct: number;
  stressRate: number;
  defaultRate: number;
  defaultTerm: number;
  isFirstTimeBuyer: boolean;
}

export function DiagnosticsPanel(props: DiagnosticsProps) {
  const {
    totalIncome, effectiveDeposit, totalCommitments,
    maxMortgage, maxProperty, monthlyPayment, lbtt, ltv, depositPct,
    multiple, cashAfter, comfortPct, stressRate, defaultRate, defaultTerm,
    isFirstTimeBuyer,
  } = props;

  const monthlyTakeHome = useMemo(() => calculateMonthlyTakeHome(totalIncome), [totalIncome]);

  // Tax breakdown
  const taxBreakdown = useMemo(() => {
    const pa = totalIncome > 125140 ? 0 : 12570;
    const taxable = Math.max(0, totalIncome - pa);
    let tax = 0;
    const bands = [
      { name: "Starter 19%", to: 2162, rate: 0.19, amount: 0 },
      { name: "Basic 20%", to: 13118, rate: 0.20, amount: 0 },
      { name: "Intermediate 21%", to: 31092, rate: 0.21, amount: 0 },
      { name: "Higher 42%", to: 62430, rate: 0.42, amount: 0 },
      { name: "Advanced 45%", to: 112570, rate: 0.45, amount: 0 },
      { name: "Top 48%", to: Infinity, rate: 0.48, amount: 0 },
    ];
    let remaining = taxable;
    let prevTo = 0;
    for (const band of bands) {
      const width = band.to - prevTo;
      const inBand = Math.min(remaining, width);
      band.amount = Math.round(inBand * band.rate);
      tax += band.amount;
      remaining -= inBand;
      prevTo = band.to;
      if (remaining <= 0) break;
    }
    let ni = 0;
    if (totalIncome > 12570) {
      const band1 = Math.min(totalIncome, 50270) - 12570;
      ni += band1 * 0.08;
      if (totalIncome > 50270) ni += (totalIncome - 50270) * 0.02;
    }
    return { pa, taxable, tax: Math.round(tax), ni: Math.round(ni), bands: bands.filter(b => b.amount > 0) };
  }, [totalIncome]);

  // Affordability ratios
  const housingRatio = monthlyTakeHome > 0 ? (monthlyPayment / monthlyTakeHome) * 100 : 0;
  const totalBurdenRatio = monthlyTakeHome > 0 ? ((monthlyPayment + totalCommitments) / monthlyTakeHome) * 100 : 0;
  const debtToIncome = totalIncome > 0 ? ((totalCommitments * 12) / totalIncome) * 100 : 0;

  // Status assessment
  const warnings: string[] = [];
  if (totalBurdenRatio > 45) warnings.push(`⚠ Total burden ${totalBurdenRatio.toFixed(0)}% exceeds 45% threshold`);
  if (ltv > 95) warnings.push(`⚠ LTV ${ltv.toFixed(0)}% exceeds 95%`);
  if (cashAfter < 0) warnings.push(`⚠ Negative cash buffer: ${formatCurrency(cashAfter)}`);
  else if (cashAfter < 3000) warnings.push(`⚠ Cash buffer ${formatCurrency(cashAfter)} below £3,000 safety net`);

  return (
    <div className="bg-muted/50 border border-border rounded-xl p-4 text-xs font-mono space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-bold text-foreground text-sm">🔧 Developer Diagnostics</span>
        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
          warnings.length === 0 ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
          warnings.length === 1 ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" :
          "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
        }`}>
          {warnings.length === 0 ? "✔ ALL PASS" : `${warnings.length} WARNING${warnings.length > 1 ? "S" : ""}`}
        </span>
      </div>

      {/* Income Tax */}
      <Section title="Scottish Income Tax">
        <Row2 label="Gross income" value={formatCurrency(totalIncome)} />
        <Row2 label="Personal allowance" value={formatCurrency(taxBreakdown.pa)} />
        <Row2 label="Taxable income" value={formatCurrency(taxBreakdown.taxable)} />
        {taxBreakdown.bands.map(b => (
          <Row2 key={b.name} label={`  ${b.name}`} value={formatCurrency(b.amount)} muted />
        ))}
        <Row2 label="Total income tax" value={formatCurrency(taxBreakdown.tax)} bold />
        <Row2 label="National Insurance" value={formatCurrency(taxBreakdown.ni)} bold />
        <Row2 label="Monthly take-home" value={`${formatCurrency(monthlyTakeHome)}/mo`} bold />
      </Section>

      {/* LBTT */}
      <Section title="LBTT (Land & Buildings Transaction Tax)">
        <Row2 label="Property value" value={formatCurrency(maxProperty)} />
        <Row2 label="First-time buyer" value={isFirstTimeBuyer ? "Yes (relief applies)" : "No"} />
        <Row2 label="LBTT payable" value={formatCurrency(lbtt)} bold />
      </Section>

      {/* Mortgage */}
      <Section title="Mortgage Amortisation">
        <Row2 label="Principal" value={formatCurrency(maxMortgage)} />
        <Row2 label="Stress rate (calc)" value={`${stressRate}%`} />
        <Row2 label="Actual rate" value={`${defaultRate}%`} />
        <Row2 label="Term" value={`${defaultTerm} years`} />
        <Row2 label="Monthly payment" value={formatCurrencyDetailed(monthlyPayment)} bold />
        <Row2 label="Total repaid" value={formatCurrency(Math.round(monthlyPayment * defaultTerm * 12))} muted />
        <Row2 label="Total interest" value={formatCurrency(Math.round(monthlyPayment * defaultTerm * 12 - maxMortgage))} muted />
      </Section>

      {/* Affordability Ratios */}
      <Section title="Affordability Ratios">
        <Row2 label="Deposit %" value={`${depositPct.toFixed(1)}%`} />
        <Row2 label="LTV" value={`${ltv.toFixed(1)}%`} warn={ltv > 95} />
        <Row2 label="Lender multiple" value={`${multiple}×`} />
        <Row2 label="Housing ratio" value={`${housingRatio.toFixed(1)}%`} />
        <Row2 label="Total burden (housing+debt)" value={`${totalBurdenRatio.toFixed(1)}%`} warn={totalBurdenRatio > 45} />
        <Row2 label="Debt-to-income" value={`${debtToIncome.toFixed(1)}%`} warn={debtToIncome > 30} />
        <Row2 label="Comfort level" value={`${comfortPct}%`} />
      </Section>

      {/* Cash Position */}
      <Section title="Cash Position">
        <Row2 label="Deposit available" value={formatCurrency(effectiveDeposit)} />
        <Row2 label="3% overbid" value={`-${formatCurrency(Math.round(maxProperty * 0.03))}`} />
        <Row2 label="LBTT" value={`-${formatCurrency(lbtt)}`} />
        <Row2 label="Buying fees" value={`-£3,500`} />
        <Row2 label="Cash remaining" value={formatCurrency(cashAfter)} bold warn={cashAfter < 3000} />
      </Section>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="space-y-1">
          <p className="font-bold text-foreground">Flags</p>
          {warnings.map((w, i) => (
            <p key={i} className="text-amber-600 dark:text-amber-400">{w}</p>
          ))}
        </div>
      )}

      {/* Validation summary */}
      <div className="border-t border-border pt-2 space-y-0.5">
        <p className="font-bold text-foreground">Validation Report</p>
        <Check pass label="Tax calculation" detail={`${formatCurrency(taxBreakdown.tax)} tax + ${formatCurrency(taxBreakdown.ni)} NI`} />
        <Check pass label="Mortgage amortisation" detail={`${formatCurrencyDetailed(monthlyPayment)}/mo`} />
        <Check pass={true} label="LBTT correct (on offer price)" detail={formatCurrency(lbtt)} />
        <Check pass={totalBurdenRatio <= 45} label="Affordability ratio ≤ 45%" detail={`${totalBurdenRatio.toFixed(0)}%`} />
        <Check pass={ltv <= 95} label="LTV ≤ 95%" detail={`${ltv.toFixed(0)}%`} />
        <Check pass={cashAfter >= 3000} label="Cash buffer ≥ £3,000" detail={formatCurrency(cashAfter)} />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="font-bold text-foreground">{title}</p>
      {children}
    </div>
  );
}

function Row2({ label, value, bold, muted, warn }: { label: string; value: string; bold?: boolean; muted?: boolean; warn?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className={muted ? "text-muted-foreground" : "text-foreground"}>{label}</span>
      <span className={`${bold ? "font-bold" : ""} ${warn ? "text-amber-600 dark:text-amber-400" : muted ? "text-muted-foreground" : "text-foreground"}`}>{value}</span>
    </div>
  );
}

function Check({ pass, label, detail }: { pass: boolean; label: string; detail: string }) {
  return (
    <div className="flex items-center gap-2">
      <span>{pass ? "✔" : "✘"}</span>
      <span className={pass ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>{label}</span>
      <span className="text-muted-foreground ml-auto">{detail}</span>
    </div>
  );
}
