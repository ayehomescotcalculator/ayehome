import { formatCurrency } from "@/lib/mortgage";
import { getIncomeMultiple } from "@/lib/affordability-engine";
import { toIncomeBand } from "@/lib/quotes";

export interface BrokerLeadData {
  applicants: 1 | 2;
  salary1: number;
  salary2: number;
  monthlyTakeHome: number;
  totalCommitments: number;
  deposit: number;            // savings only
  isFirstTimeBuyer: boolean;
  isMover: boolean;
  // Property scenario
  homeReportValue: number;
  offerPrice: number;
  overbidCash: number;
  overbidPct: number;
  depositCash: number;
  depositPct: number;
  mortgageAmount: number;
  ltv: number;
  rate: number;
  term: number;
  region: string;
  // Tax & fees
  lbtt: number;
  ads: number;
  legalFees: number;
  // Cash position
  totalCashNeeded: number;
  cashRemaining: number;
  availableCash: number;       // savings + equity
  equity: number;
  // Selling details (movers)
  sellingPrice?: number;
  mortgageBalance?: number;
  sellingCosts?: number;
  netSaleProceeds?: number;
  // Affordability
  monthlyPayment: number;
  stressPayment: number;
  comfortLevel: string;
}

function ltvBand(ltv: number): string {
  if (ltv <= 60) return "≤60%";
  if (ltv <= 75) return "60–75%";
  if (ltv <= 80) return "75–80%";
  if (ltv <= 85) return "80–85%";
  if (ltv <= 90) return "85–90%";
  if (ltv <= 95) return "90–95%";
  return ">95%";
}

function affordabilityStatus(monthlyPayment: number, monthlyTakeHome: number): { label: string; icon: string } {
  if (monthlyTakeHome <= 0) return { label: "No income data", icon: "✖" };
  const ratio = (monthlyPayment / monthlyTakeHome) * 100;
  if (ratio <= 25) return { label: "Within comfort", icon: "✔" };
  if (ratio <= 35) return { label: "Stretch", icon: "⚠" };
  return { label: "Exceeds comfort", icon: "✖" };
}

function clientStatus(cashRemaining: number, ltv: number): { label: string; detail: string; constraint: string; nextAction: string } {
  const gap = Math.max(0, 5000 - cashRemaining);
  if (cashRemaining < 0) return {
    label: "Structuring required",
    detail: `Shortfall of ${formatCurrency(Math.abs(cashRemaining))} — needs more savings or lower target`,
    constraint: `Cash shortfall of ${formatCurrency(Math.abs(cashRemaining))}`,
    nextAction: `Client should reduce target price or increase savings by ${formatCurrency(Math.abs(cashRemaining))} before proceeding`
  };
  if (ltv > 90 || cashRemaining < 3000) return {
    label: "Proceedable with constraint",
    detail: `${cashRemaining < 5000 ? `Low cash buffer (${formatCurrency(gap)} below recommended level)` : "High LTV may limit product availability"} — product selection and timing key`,
    constraint: ltv > 90 ? `High LTV (${ltv.toFixed(1)}%) limits product range` : `Low cash buffer (${formatCurrency(gap)} below recommended level)`,
    nextAction: cashRemaining < 5000
      ? `Client should either:\n  • Increase savings by ~${formatCurrency(gap)} before proceeding, or\n  • Explore higher LTV / lower deposit structures with broker guidance`
      : `• Explore lower LTV structures to unlock better rates\n  • Consider timing vs proceeding now`
  };
  return {
    label: "Ready to proceed",
    detail: "Clean case — standard lending criteria likely met",
    constraint: "None — strong position",
    nextAction: "• Optimise product selection at current LTV\n  • Protection & insurance review"
  };
}

export function generateBrokerSnapshot(data: BrokerLeadData): string {
  const totalIncome = data.salary1 + (data.applicants === 2 ? data.salary2 : 0);
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const maxComfortPayment = Math.round(data.monthlyTakeHome * 0.25);
  const aff = affordabilityStatus(data.monthlyPayment, data.monthlyTakeHome);
  const incomeMultiple = data.mortgageAmount > 0 && totalIncome > 0 ? (data.mortgageAmount / totalIncome).toFixed(1) : "N/A";
  const status = clientStatus(data.cashRemaining, data.ltv);
  const shortfall = data.cashRemaining < 0 ? Math.abs(data.cashRemaining) : 0;
  const fundingGap = Math.max(0, 5000 - data.cashRemaining);
  const monthlyGross = totalIncome / 12;
  const cashToComplete = monthlyGross > 0 ? (data.cashRemaining / monthlyGross).toFixed(1) : "N/A";

  // Scottish model: deposit % is on Home Report, not purchase price
  const depositPctOfHR = data.homeReportValue > 0
    ? ((data.depositCash / data.homeReportValue) * 100).toFixed(1)
    : "0";

  // Dual LTV: lender prices on HR (the true LTV); purchase-price LTV shown for context only.
  const ltvVsHR = data.homeReportValue > 0
    ? ((data.mortgageAmount / data.homeReportValue) * 100).toFixed(1)
    : "0";
  const ltvVsPurchase = data.offerPrice > 0
    ? ((data.mortgageAmount / data.offerPrice) * 100).toFixed(1)
    : "0";

  // Proceedability line
  const proceedability = data.cashRemaining < 0
    ? `✖ Cannot proceed today — funding gap of ${formatCurrency(shortfall)}`
    : data.cashRemaining < 5000
    ? `⚠ Can proceed today, but below recommended safety buffer`
    : `✔ Can proceed today with comfortable buffer`;

  // Lifestyle zone (housing + commitments / take-home)
  const lifeRatio = data.monthlyTakeHome > 0
    ? ((data.monthlyPayment + data.totalCommitments) / data.monthlyTakeHome) * 100
    : 0;
  const lifeZone =
    lifeRatio < 35 ? "🟢 Comfortable" :
    lifeRatio < 45 ? "🟠 Tight" :
                     "🔴 Stretched";

  let output = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  AYEHOME — BROKER LEAD SUMMARY
  Comfortable Buying Power · Scottish Reality Check
  Generated: ${date}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Comfortable Buying Power: ${formatCurrency(data.offerPrice)}
  Lifestyle Zone:         ${lifeZone} (${lifeRatio.toFixed(0)}% of take-home)


CLIENT DETAILS
─────────────────────────────────────────
  Applicants:             ${data.applicants === 1 ? "Single" : "Joint"}
  Buyer Type:             ${data.isFirstTimeBuyer ? "First-Time Buyer" : "Home Mover"}
  Region:                 ${data.region}

INCOME & AFFORDABILITY
─────────────────────────────────────────
  Gross Income (band):    ${toIncomeBand(totalIncome)} ${data.applicants === 2 ? "(joint)" : "(single)"}
  Net Monthly Income:     ${formatCurrency(data.monthlyTakeHome)}/mo
  Monthly Commitments:    ${formatCurrency(data.totalCommitments)}/mo

  Max Comfortable (25%):  ${formatCurrency(maxComfortPayment)}/mo
  Est. Mortgage Payment:  ${formatCurrency(Math.round(data.monthlyPayment))}/mo
  Stress Test (5.5%):     ${formatCurrency(Math.round(data.stressPayment))}/mo

  Affordability Position: ${aff.icon} ${aff.label}

PROPERTY SCENARIO (SCOTLAND)
─────────────────────────────────────────
  Home Report Value:      ${formatCurrency(data.homeReportValue)}
  Overbid:                ${formatCurrency(data.overbidCash)} (${data.overbidPct}% of HR)
  Purchase Price:         ${formatCurrency(data.offerPrice)}

  Scottish Lending Model:
  Lender values at HR:    ${formatCurrency(data.homeReportValue)}
  Deposit (${depositPctOfHR}% of HR):  ${formatCurrency(data.depositCash)}
  Mortgage Required:      ${formatCurrency(data.mortgageAmount)}
  LTV (vs Home Report):   ${ltvVsHR}%
  LTV (vs Purchase):      ${ltvVsPurchase}%
  Rate Used:              ${data.rate}%
  Term:                   ${data.term} years

  Note: Mortgage is capped at Home Report value.
  Overbid is 100% cash — not covered by the lender.`;

  // Move viability section for movers
  if (data.isMover && data.sellingPrice && data.sellingPrice > 0) {
    output += `

MOVE VIABILITY (CORE INSIGHT)
─────────────────────────────────────────
  SELLING SIDE
  Sale Price:             ${formatCurrency(data.sellingPrice)}
  Mortgage Balance:       ${formatCurrency(data.mortgageBalance || 0)}
  Selling Costs:          ${formatCurrency(data.sellingCosts || 0)}
  Net Sale Proceeds:      ${formatCurrency(data.netSaleProceeds || 0)}

  BUYING SIDE
  Total Cash Available:   ${formatCurrency(data.availableCash)}
    Savings / Cash:       ${formatCurrency(data.deposit)}
    From Sale:            ${formatCurrency(data.netSaleProceeds || 0)}

  Cash Required Breakdown:
    Deposit (on HR):      ${formatCurrency(data.depositCash)}
    Overbid (cash only):  ${formatCurrency(data.overbidCash)}
    LBTT:                 ${formatCurrency(data.lbtt)}${data.ads > 0 ? `\n    ADS (6%):              ${formatCurrency(data.ads)}` : ""}
    Legal (buy):          ${formatCurrency(data.legalFees)}
    ─────────────────
    Total Cash Required:  ${formatCurrency(data.totalCashNeeded)}

  Cash After Purchase:    ${formatCurrency(data.cashRemaining)}
  Recommended Minimum:    ${formatCurrency(5000)}
  ${data.cashRemaining >= 5000 ? "" : `Funding Gap to Safe:    ${formatCurrency(fundingGap)}`}

  Proceedability:         ${proceedability}`;
  } else {
    // FTB cash breakdown
    output += `

CASH POSITION
─────────────────────────────────────────
  Savings:                ${formatCurrency(data.deposit)}

  Cash Required Breakdown:
    Deposit (on HR):      ${formatCurrency(data.depositCash)}
    Overbid (cash only):  ${formatCurrency(data.overbidCash)}
    LBTT:                 ${formatCurrency(data.lbtt)}${data.isFirstTimeBuyer ? " (FTB relief applied)" : ""}${data.ads > 0 ? `\n    ADS (6%):              ${formatCurrency(data.ads)}` : ""}
    Legal (buy):          ${formatCurrency(data.legalFees)}
    ─────────────────
    Total Cash Required:  ${formatCurrency(data.totalCashNeeded)}

  Cash After Purchase:    ${formatCurrency(data.cashRemaining)}
  Recommended Minimum:    ${formatCurrency(5000)}
  ${data.cashRemaining >= 5000 ? "" : `Funding Gap to Safe:    ${formatCurrency(fundingGap)}`}

  Proceedability:         ${proceedability}`;
  }

  output += `

LENDING POSITION
─────────────────────────────────────────
  Loan Size:              ${formatCurrency(data.mortgageAmount)}
  LTV Band:               ${ltvBand(data.ltv)}
  Income Multiple:        ${incomeMultiple}x (max ${getIncomeMultiple(data.applicants)}x)

  Cash Buffer:            ${formatCurrency(data.cashRemaining)} (~${cashToComplete}x monthly income)
  ${typeof cashToComplete === "string" && cashToComplete !== "N/A" ? (parseFloat(cashToComplete) >= 3 ? "✔ Strong post-purchase resilience" : parseFloat(cashToComplete) >= 1 ? "⚠ Limited post-purchase runway" : "✖ Minimal safety net — one unexpected cost could destabilise") : ""}

  Key Considerations:
  ${data.ltv > 90 ? "⚠ Higher LTV may limit product availability\n  " : ""}${data.overbidCash > 0 ? "⚠ Overbid requires additional cash beyond valuation — lender won't cover it\n  " : ""}${data.cashRemaining < 3000 ? "⚠ Thin cash buffer — risk of aborted purchase\n  " : ""}${data.ltv <= 90 && data.cashRemaining >= 3000 ? "✔ Standard criteria — wide product range available\n  " : ""}

BROKER OPPORTUNITY
─────────────────────────────────────────
  Status:                 ${status.label}
  Primary Constraint:     ${status.constraint}

  Next Best Action:
  ${status.nextAction}
  ${data.isMover ? "\n  • Review sale timing and bridging options" : ""}
  • Protection & insurance review

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Generated by AyeHome · Scotland-only
  "Can I actually ${data.isMover ? "move" : "buy"}?" — answered properly

  All figures are estimates — formal DIP required.
  Scottish tax bands used for take-home calculation.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

  return output.trim();
}

/** @deprecated Use generateBrokerSnapshot + edge function instead */
export function generateBrokerPDF(data: BrokerLeadData) {
  const content = generateBrokerSnapshot(data);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  a.download = `AyeHome-Broker-Lead-${date.replace(/ /g, "-")}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
