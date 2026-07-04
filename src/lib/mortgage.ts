// Scottish tax/NI take-home (simplified 2024/25)
export function calculateMonthlyTakeHome(annualGross: number): number {
  // Personal allowance
  const pa = annualGross > 125140 ? 0 : 12570;
  const taxable = Math.max(0, annualGross - pa);

  // Scottish income tax bands
  let tax = 0;
  // Scottish income tax bands 2025/26 (taxable income thresholds)
  const bands = [
    { to: 2827, rate: 0.19 },    // Starter  (£12,571–£15,397)
    { to: 14921, rate: 0.20 },   // Basic    (£15,398–£27,491)
    { to: 31092, rate: 0.21 },   // Intermediate (£27,492–£43,662)
    { to: 62430, rate: 0.42 },   // Higher   (£43,663–£75,000)
    { to: 112570, rate: 0.45 },  // Advanced (£75,001–£125,140)
    { to: Infinity, rate: 0.48 }, // Top      (£125,141+)
  ];
  let remaining = taxable;
  let prevTo = 0;
  for (const band of bands) {
    const width = band.to - prevTo;
    const inBand = Math.min(remaining, width);
    tax += inBand * band.rate;
    remaining -= inBand;
    prevTo = band.to;
    if (remaining <= 0) break;
  }

  // NI (Class 1, 2024/25: 8% on £12,570–£50,270, 2% above)
  let ni = 0;
  if (annualGross > 12570) {
    const band1 = Math.min(annualGross, 50270) - 12570;
    ni += band1 * 0.08;
    if (annualGross > 50270) {
      ni += (annualGross - 50270) * 0.02;
    }
  }

  return Math.round((annualGross - tax - ni) / 12);
}

// Scottish LBTT (Land and Buildings Transaction Tax) bands 2024/25
export function calculateLBTT(price: number, isFirstTimeBuyer: boolean): number {
  if (isFirstTimeBuyer && price <= 175000) return 0;

  let tax = 0;
  const bands = isFirstTimeBuyer
    ? [
        { from: 0, to: 175000, rate: 0 },
        { from: 175000, to: 250000, rate: 0.02 },
        { from: 250000, to: 325000, rate: 0.05 },
        { from: 325000, to: 750000, rate: 0.1 },
        { from: 750000, to: Infinity, rate: 0.12 },
      ]
    : [
        { from: 0, to: 145000, rate: 0 },
        { from: 145000, to: 250000, rate: 0.02 },
        { from: 250000, to: 325000, rate: 0.05 },
        { from: 325000, to: 750000, rate: 0.1 },
        { from: 750000, to: Infinity, rate: 0.12 },
      ];

  for (const band of bands) {
    if (price <= band.from) break;
    const taxable = Math.min(price, band.to) - band.from;
    tax += taxable * band.rate;
  }

  return Math.round(tax);
}

export function calculateMonthlyPayment(
  principal: number,
  annualRate: number,
  termYears: number
): number {
  const monthlyRate = annualRate / 100 / 12;
  const numPayments = termYears * 12;
  if (monthlyRate === 0) return principal / numPayments;
  const payment =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
    (Math.pow(1 + monthlyRate, numPayments) - 1);
  return Math.round(payment * 100) / 100;
}

export function calculateMaxBorrowing(
  totalIncome: number,
  monthlyCommitments: number,
  multiplier: number = 4.5
): number {
  const adjustedIncome = totalIncome - monthlyCommitments * 12;
  return Math.max(0, Math.round(adjustedIncome * multiplier));
}

/** Given a monthly budget and rate/term, what principal can you borrow? */
export function calculatePrincipalFromPayment(
  monthlyPayment: number,
  annualRate: number,
  termYears: number
): number {
  const monthlyRate = annualRate / 100 / 12;
  const numPayments = termYears * 12;
  if (monthlyRate === 0) return monthlyPayment * numPayments;
  const principal =
    monthlyPayment * (Math.pow(1 + monthlyRate, numPayments) - 1) /
    (monthlyRate * Math.pow(1 + monthlyRate, numPayments));
  return Math.round(principal);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyDetailed(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Single source of truth for Loan-to-Value in the Scottish mortgage model.
 *
 * Scottish lenders lend against the Home Report value, NOT the offer price.
 * Any overbid above the Home Report must be paid in cash, so the offer price
 * is irrelevant to the LTV calculation.
 *
 *   LTV (%) = mortgageAmount / homeReportValue * 100
 *
 * Returns a number with 1 decimal place of precision, or 0 if the Home Report
 * value is missing/invalid (callers should guard with a falsy check if they
 * want to hide the figure entirely).
 */
export function calculateLTV(mortgageAmount: number, homeReportValue: number): number {
  if (!homeReportValue || homeReportValue <= 0) return 0;
  return Math.round((mortgageAmount / homeReportValue) * 1000) / 10;
}
