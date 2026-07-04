/**
 * Scottish Fees Engine — Phase 1 (pure functions only)
 *
 * Single source of truth for all transactional fees on AyeHome.
 * Every fee here is derived from an explicit rule that can be unit-tested.
 * No UI, no engine wiring — just functions and defaults.
 *
 * Scope (per spec):
 *   - LBTT (purchase) with First-Time Buyer relief
 *   - Buyer legal fees
 *   - Seller legal fees
 *   - Home Report (seller)
 *   - Estate agency fee (+ optional VAT)
 *   - Removals
 *   - Mortgage product fee (flat or % of loan, upfront or added-to-loan)
 *   - Scottish overbid rule (lendable value capped at Home Report)
 *
 * Rounding: keep values as full pounds where the rule rounds (LBTT, overbid cash);
 * preserve pence internally for percentage fees, round at presentation layer.
 */

// ── Defaults (typical Scottish values) ──────────────────────────────
export const FEE_DEFAULTS = {
  buyerLegalFees: 1390,
  sellerLegalFees: 1317,
  homeReport: 500,
  removals: 900,
  estateAgentPercent: 0.0118, // 1.18% of sale price
  vatRate: 0.20,
  vatEnabledOnEstateAgent: true,
} as const;

// ── LBTT ────────────────────────────────────────────────────────────
export interface LbttBand {
  from: number;
  to: number;
  rate: number;
  taxable: number;
  tax: number;
}

export interface LbttBreakdown {
  total: number;
  bands: LbttBand[];
  firstTimeBuyer: boolean;
}

const LBTT_BANDS_STANDARD = [
  { from: 0, to: 145_000, rate: 0 },
  { from: 145_000, to: 250_000, rate: 0.02 },
  { from: 250_000, to: 325_000, rate: 0.05 },
  { from: 325_000, to: 750_000, rate: 0.10 },
  { from: 750_000, to: Infinity, rate: 0.12 },
];

// FTB relief lifts nil-rate band to £175,000.
// Max relief value is £600 (the 2% saving on the £30k between £145k and £175k).
const LBTT_BANDS_FTB = [
  { from: 0, to: 175_000, rate: 0 },
  { from: 175_000, to: 250_000, rate: 0.02 },
  { from: 250_000, to: 325_000, rate: 0.05 },
  { from: 325_000, to: 750_000, rate: 0.10 },
  { from: 750_000, to: Infinity, rate: 0.12 },
];

export function calculateLbtt(price: number, firstTimeBuyer: boolean): LbttBreakdown {
  const p = Math.max(0, price);
  const bands = (firstTimeBuyer ? LBTT_BANDS_FTB : LBTT_BANDS_STANDARD)
    .map((b) => {
      const taxable = p > b.from ? Math.min(p, b.to) - b.from : 0;
      const tax = Math.round(taxable * b.rate);
      return { ...b, taxable, tax };
    });
  const total = bands.reduce((sum, b) => sum + b.tax, 0);
  return { total, bands, firstTimeBuyer };
}

// ── Estate agency fee ───────────────────────────────────────────────
export interface EstateAgentFeeInput {
  salePrice: number;
  agencyPercent?: number;       // decimal, e.g. 0.0118
  vatEnabled?: boolean;
  vatRate?: number;             // decimal, e.g. 0.20
}

export interface EstateAgentFeeBreakdown {
  base: number;
  vat: number;
  total: number;
  agencyPercent: number;
  vatRate: number;
  vatEnabled: boolean;
}

export function calculateEstateAgentFee(input: EstateAgentFeeInput): EstateAgentFeeBreakdown {
  const salePrice = Math.max(0, input.salePrice);
  const agencyPercent = input.agencyPercent ?? FEE_DEFAULTS.estateAgentPercent;
  const vatEnabled = input.vatEnabled ?? FEE_DEFAULTS.vatEnabledOnEstateAgent;
  const vatRate = input.vatRate ?? FEE_DEFAULTS.vatRate;
  const base = Math.round(salePrice * agencyPercent);
  const vat = vatEnabled ? Math.round(base * vatRate) : 0;
  return { base, vat, total: base + vat, agencyPercent, vatRate, vatEnabled };
}

// ── Mortgage product / arrangement fee ──────────────────────────────
export type MortgageFeeType = "none" | "flat" | "percent";
export type MortgageFeeTreatment = "upfront" | "addToLoan";

export interface MortgageFeeInput {
  baseLoan: number;
  feeType: MortgageFeeType;
  feeValue: number;             // pounds if flat; decimal if percent (e.g. 0.01 = 1%)
  treatment: MortgageFeeTreatment;
}

export interface MortgageFeeBreakdown {
  feeAmount: number;
  finalLoan: number;
  upfrontFee: number;           // £ added to upfront cash needed
  addedToLoan: number;          // £ added to mortgage principal
}

export function calculateMortgageFee(input: MortgageFeeInput): MortgageFeeBreakdown {
  const baseLoan = Math.max(0, input.baseLoan);
  let feeAmount = 0;
  if (input.feeType === "flat") feeAmount = Math.max(0, input.feeValue);
  else if (input.feeType === "percent") feeAmount = Math.round(baseLoan * Math.max(0, input.feeValue));

  // Mutually exclusive treatment — never double-count.
  const addedToLoan = input.treatment === "addToLoan" ? feeAmount : 0;
  const upfrontFee = input.treatment === "upfront" ? feeAmount : 0;
  const finalLoan = baseLoan + addedToLoan;
  return { feeAmount, finalLoan, upfrontFee, addedToLoan };
}

// ── Scottish overbid rule ───────────────────────────────────────────
// Lendable value is capped at the Home Report valuation. Anything paid above
// the Home Report MUST come from cash.
export interface OverbidBreakdown {
  overbidCash: number;
  lendableValueCap: number;
}

export function calculateOverbidCash(homeReportValue: number, offerPrice: number): OverbidBreakdown {
  const hr = Math.max(0, homeReportValue);
  const offer = Math.max(0, offerPrice);
  return {
    overbidCash: Math.max(0, offer - hr),
    lendableValueCap: hr,
  };
}

// ── Selling costs (mover sale side) ─────────────────────────────────
export interface SellingCostsInput {
  salePrice: number;
  mortgageRemaining: number;
  sellerLegalFees?: number;
  homeReport?: number;
  removals?: number;            // moving costs (optional here; can also be counted on purchase side — never both)
  estateAgent?: EstateAgentFeeInput;
}

export interface SellingCostsBreakdown {
  salePrice: number;
  mortgageRemaining: number;
  sellerLegalFees: number;
  homeReport: number;
  removals: number;
  estateAgent: EstateAgentFeeBreakdown;
  totalSellingCosts: number;    // fees only, excludes mortgage payoff
  netSaleProceeds: number;      // salePrice − mortgageRemaining − totalSellingCosts
}

export function calculateSellingCosts(input: SellingCostsInput): SellingCostsBreakdown {
  const salePrice = Math.max(0, input.salePrice);
  const mortgageRemaining = Math.max(0, input.mortgageRemaining);
  const sellerLegalFees = input.sellerLegalFees ?? FEE_DEFAULTS.sellerLegalFees;
  const homeReport = input.homeReport ?? FEE_DEFAULTS.homeReport;
  const removals = input.removals ?? 0; // by default count removals on purchase side
  const estateAgent = calculateEstateAgentFee({ salePrice, ...input.estateAgent });
  const totalSellingCosts = sellerLegalFees + homeReport + removals + estateAgent.total;
  const netSaleProceeds = salePrice - mortgageRemaining - totalSellingCosts;
  return {
    salePrice,
    mortgageRemaining,
    sellerLegalFees,
    homeReport,
    removals,
    estateAgent,
    totalSellingCosts,
    netSaleProceeds,
  };
}

// ── Purchase costs (FTB or mover buy side) ──────────────────────────
export interface PurchaseCostsInput {
  purchasePrice: number;
  homeReportValue: number;
  deposit: number;
  firstTimeBuyer: boolean;
  buyerLegalFees?: number;
  removals?: number;
  mortgageFee?: MortgageFeeInput; // baseLoan auto-derived if omitted
}

export interface PurchaseCostsBreakdown {
  purchasePrice: number;
  homeReportValue: number;
  deposit: number;
  baseLoan: number;
  overbid: OverbidBreakdown;
  lbtt: LbttBreakdown;
  buyerLegalFees: number;
  removals: number;
  mortgageFee: MortgageFeeBreakdown;
  finalLoan: number;            // baseLoan + (mortgageFee added to loan)
  upfrontCashNeeded: number;    // deposit + overbidCash + LBTT + legal + removals + (upfront mortgage fee)
}

export function calculatePurchaseCosts(input: PurchaseCostsInput): PurchaseCostsBreakdown {
  const purchasePrice = Math.max(0, input.purchasePrice);
  const homeReportValue = Math.max(0, input.homeReportValue || purchasePrice);
  const deposit = Math.max(0, input.deposit);
  const buyerLegalFees = input.buyerLegalFees ?? FEE_DEFAULTS.buyerLegalFees;
  const removals = input.removals ?? FEE_DEFAULTS.removals;

  const overbid = calculateOverbidCash(homeReportValue, purchasePrice);
  const lbtt = calculateLbtt(purchasePrice, input.firstTimeBuyer);

  // baseLoan = lendable value cap − deposit. Deposit is treated as paid against HR.
  const baseLoan = Math.max(0, overbid.lendableValueCap - deposit);

  const mortgageFeeInput: MortgageFeeInput = input.mortgageFee
    ? { ...input.mortgageFee, baseLoan }
    : { baseLoan, feeType: "none", feeValue: 0, treatment: "upfront" };
  const mortgageFee = calculateMortgageFee(mortgageFeeInput);

  const upfrontCashNeeded =
    deposit + overbid.overbidCash + lbtt.total + buyerLegalFees + removals + mortgageFee.upfrontFee;

  return {
    purchasePrice,
    homeReportValue,
    deposit,
    baseLoan,
    overbid,
    lbtt,
    buyerLegalFees,
    removals,
    mortgageFee,
    finalLoan: mortgageFee.finalLoan,
    upfrontCashNeeded,
  };
}

// ── Cash remaining after move ───────────────────────────────────────
export function calculateCashRemaining(params: {
  savings: number;
  netSaleProceeds?: number;     // 0 for FTB
  upfrontCashNeeded: number;
}): number {
  return (params.savings + (params.netSaleProceeds ?? 0)) - params.upfrontCashNeeded;
}
