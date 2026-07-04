/**
 * AyeHome Scottish Affordability Engine
 * Single source of truth for all budget calculations.
 *
 * Three ceilings – lowest wins:
 *   1. Income   (gross × multiple)
 *   2. Comfort  ((takeHome − commitments) × comfortPct → inverse‑amortise)
 *   3. Cash     (savings − fees − taxes) ÷ (deposit% + overbid%)
 */

import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
  calculateLTV,
} from "./mortgage";

// ── Constants ──────────────────────────────────────────────────
export const ADS_RATE = 0.06;
export const MIN_CASH_BUFFER = 1000;
export const DEFAULT_LEGAL_FEES = 3000;        // FTB baseline (legal £1,456 + moving £500 + mortgage £999 ≈ £2,955)
export const MOVER_LEGAL_FEES = 3000;          // Buyers also moving — same buyer-side cost; ERC modelled separately
export const SAFETY_BUFFER = 3000;
export const STRESS_RATE = 5.5;
export const DEFAULT_RATE = 4.0;
export const DEFAULT_TERM = 30;

/** Default buyer purchase costs (legal + mortgage + moving) based on buyer type. */
export function getBuyerCosts(buyerType: BuyerType): number {
  return buyerType === "ftb" ? DEFAULT_LEGAL_FEES : MOVER_LEGAL_FEES;
}

// ── Types ──────────────────────────────────────────────────────
export type BuyerType = "ftb" | "mover" | "additional";
export type BindingConstraint = "income" | "comfort" | "cash";
export type LifestyleZone = "comfortable" | "tight" | "stretched";

/**
 * Classify lifestyle headroom from monthly housing + commitments vs take-home.
 * < 35% → comfortable, 35–45% → tight, ≥ 45% → stretched.
 */
export function classifyLifestyle(params: {
  monthlyPayment: number;
  monthlyCommitments: number;
  monthlyTakeHome: number;
}): LifestyleZone {
  const { monthlyPayment, monthlyCommitments, monthlyTakeHome } = params;
  if (monthlyTakeHome <= 0) return "stretched";
  const ratio = (Math.max(0, monthlyPayment) + Math.max(0, monthlyCommitments)) / monthlyTakeHome;
  if (ratio < 0.35) return "comfortable";
  if (ratio < 0.45) return "tight";
  return "stretched";
}

export interface AffordabilityInput {
  applicants: 1 | 2;
  income1: number;
  income2: number;
  savings: number;
  monthlyCommitments: number;
  comfortPct: number;        // decimal 0.15 – 0.30
  overbidPct: number;        // decimal 0.00 – 0.20
  interestRate: number;      // annual, e.g. 4.0
  mortgageTermYears: number;
  buyerType: BuyerType;
  depositPct?: number;       // decimal, default 0.05
  legalFees?: number;        // default DEFAULT_LEGAL_FEES
  // Equity fields (for movers/additional)
  estimatedSalePrice?: number;
  mortgageRemaining?: number;
  sellingCosts?: number;
  /** Early Repayment Charge on the existing mortgage. £0 if porting or staying with the same lender. */
  ercAmount?: number;
}

export interface AffordabilityResult {
  ceilings: {
    income: number;
    comfort: number;
    cash: number;
    binding: BindingConstraint;
  };
  final: {
    homeReportValue: number;
    offerPrice: number;
    mortgageAmount: number;
    maxHomeReportValue: number;  // min(income, cash) — before comfort
    depositCash: number;
    overbidCash: number;
    lbtt: number;
    ads: number;
    fees: number;
    totalCashNeeded: number;
    cashRemaining: number;
    monthlyPayment: number;
    stressPayment: number;
    remaining: number;
    ltv: number;
    depositPct: number;       // percentage, e.g. 5
    incomeMultiple: number;
    monthlyTakeHome: number;
    totalIncome: number;
    availableCash: number;    // savings + equity
    equity: number;           // computed equity from sale
  };
  maxOffer: {
    homeReportValue: number;
    offerPrice: number;
    mortgageAmount: number;
    depositCash: number;
    depositPct: number;       // effective, percentage
    overbidCash: number;
    lbtt: number;
    ads: number;
    fees: number;
    totalCashNeeded: number;
    cashRemaining: number;
    monthlyPayment: number;
    ltv: number;
    binding: "income" | "cash" | "both";
  };
  incomeMortgageMax: number;
}


export interface ExploreResult {
  homeReport: number;
  offerPrice: number;
  mortgageAmount: number;
  depositCash: number;
  overbidCash: number;
  lbtt: number;
  ads: number;
  totalCashNeeded: number;
  cashRemaining: number;
  monthlyPayment: number;
  stressPayment: number;
  ltv: number;
  depPct: number;
  rate: number;
  term: number;
  savings: number;
  needMore: number;
  ltvTooHigh: boolean;
  lowBuffer: boolean;
  fees: number;
}

// ── Helpers ────────────────────────────────────────────────────
function clamp0(n: number): number {
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function isFtb(bt: BuyerType): boolean {
  return bt === "ftb";
}

export function getIncomeMultiple(applicants: 1 | 2): number {
  return applicants === 1 ? 4.5 : 4.0;
}

function calcLbtt(price: number, buyerType: BuyerType): number {
  return calculateLBTT(clamp0(price), isFtb(buyerType));
}

function calcAds(price: number, buyerType: BuyerType): number {
  return buyerType === "additional" ? Math.round(clamp0(price) * ADS_RATE) : 0;
}

// ── Cash ceiling solver ────────────────────────────────────────
function solveCashCeiling(
  availableCash: number,
  overbidPct: number,
  depositPct: number,
  legalFees: number,
  buyerType: BuyerType,
): number {
  const s = clamp0(availableCash - MIN_CASH_BUFFER);
  if (s <= legalFees || depositPct + overbidPct <= 0) return 0;

  function cashNeeded(hr: number): number {
    const offer = hr * (1 + overbidPct);
    return hr * depositPct + hr * overbidPct + calcLbtt(offer, buyerType) + calcAds(offer, buyerType) + legalFees;
  }

  let lo = 0;
  let hi = s / (depositPct + overbidPct);

  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (hi - lo < 0.5) break;
    if (cashNeeded(mid) <= s) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return clamp0(lo);
}

// ── Compute equity ─────────────────────────────────────────────
export function computeEquity(
  estimatedSalePrice: number,
  mortgageRemaining: number,
  sellingCosts: number,
  ercAmount: number = 0,
): number {
  return Math.max(
    0,
    clamp0(estimatedSalePrice) - clamp0(mortgageRemaining) - clamp0(sellingCosts) - clamp0(ercAmount),
  );
}

// ── Main engine ────────────────────────────────────────────────
export function runAffordability(input: AffordabilityInput): AffordabilityResult {
  const applicants = input.applicants;
  const income1 = clamp0(input.income1);
  const income2 = clamp0(input.income2);
  const totalIncome = income1 + (applicants === 2 ? income2 : 0);
  const savings = clamp0(input.savings);
  const monthlyCommitments = clamp0(input.monthlyCommitments);
  const comfortPct = Math.max(0, input.comfortPct);
  const overbidPct = Math.max(0, input.overbidPct);
  const interestRate = Math.max(0, input.interestRate);
  const termYears = Math.max(1, input.mortgageTermYears);
  const buyerType = input.buyerType;
  const depositPct = input.depositPct ?? 0.05;
  const legalFees = input.legalFees ?? getBuyerCosts(buyerType);

  // Compute equity for non-FTB buyers
  const equity = buyerType !== "ftb"
    ? computeEquity(
        input.estimatedSalePrice ?? 0,
        input.mortgageRemaining ?? 0,
        input.sellingCosts ?? 0,
        input.ercAmount ?? 0,
      )
    : 0;

  const availableCash = savings + equity;

  // Monthly take-home
  const takeHome1 = calculateMonthlyTakeHome(income1);
  const takeHome2 = applicants === 2 ? calculateMonthlyTakeHome(income2) : 0;
  const monthlyTakeHome = takeHome1 + takeHome2;

  const incomeMultiple = getIncomeMultiple(applicants);

  // ── Ceiling 1: Income ──
  const adjustedIncome = clamp0(totalIncome - monthlyCommitments * 12);
  const incomeMortgageMax = adjustedIncome * incomeMultiple;
  const incomeCeilingHr = depositPct < 1
    ? incomeMortgageMax / (1 - depositPct)
    : 0;

  // ── Ceiling 2: Comfort ──
  const availableForMortgage = clamp0(monthlyTakeHome - monthlyCommitments);
  const comfortMonthlyBudget = availableForMortgage * comfortPct;
  const comfortMortgageMax = calculatePrincipalFromPayment(
    comfortMonthlyBudget,
    interestRate,
    termYears,
  );
  const comfortCeilingHr = depositPct < 1
    ? comfortMortgageMax / (1 - depositPct)
    : 0;

  // ── Ceiling 3: Cash (uses availableCash = savings + equity) ──
  const cashCeilingHr = solveCashCeiling(
    availableCash,
    overbidPct,
    depositPct,
    legalFees,
    buyerType,
  );

  // ── Binding constraint = lowest ceiling ──
  const ceilings: Array<{ reason: BindingConstraint; hr: number }> = [
    { reason: "income", hr: clamp0(incomeCeilingHr) },
    { reason: "comfort", hr: clamp0(comfortCeilingHr) },
    { reason: "cash", hr: clamp0(cashCeilingHr) },
  ];
  ceilings.sort((a, b) => a.hr - b.hr);
  const binding = ceilings[0].reason;
  const homeReportValue = ceilings[0].hr;
  const maxHomeReportValue = Math.min(clamp0(incomeCeilingHr), clamp0(cashCeilingHr));

  // ── True Max Offer: highest HR satisfying both income and cash ──
  // Deposit flexes: any cash beyond overbid/LBTT/ADS/fees/buffer goes to deposit,
  // shrinking the mortgage. Constraints: mortgage ≤ incomeMortgageMax, LTV ≤ 95%,
  // deposit ≥ minDepositPct (lender minimum, use input depositPct as the floor).
  const minDepPct = depositPct;
  const maxLtv = 0.95;
  const solveMaxOffer = () => {
    function evalHr(h: number) {
      const offer = h * (1 + overbidPct);
      const overbidC = h * overbidPct;
      const lb = calcLbtt(offer, buyerType);
      const ad = calcAds(offer, buyerType);
      const cashForDeposit = availableCash - overbidC - lb - ad - legalFees - MIN_CASH_BUFFER;
      const minDeposit = h * minDepPct;
      const depositCashLocal = Math.max(minDeposit, cashForDeposit);
      const mortgageNeeded = Math.max(0, h - depositCashLocal);
      const cashOk = cashForDeposit >= minDeposit;
      const incomeOk = mortgageNeeded <= incomeMortgageMax + 0.5;
      const ltvOk = offer === 0 || mortgageNeeded / offer <= maxLtv + 1e-9;
      return { offer, overbidC, lb, ad, depositCashLocal, mortgageNeeded, feasible: cashOk && incomeOk && ltvOk };
    }
    const upperBound = Math.max(0, incomeMortgageMax + availableCash) * 1.2 + 1000;
    let lo = 0, hi = upperBound;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (hi - lo < 1) break;
      if (evalHr(mid).feasible) lo = mid;
      else hi = mid;
    }
    const hr = clamp0(lo);
    const e = evalHr(hr);
    const cashFloorBinds = (availableCash - e.overbidC - e.lb - e.ad - legalFees - MIN_CASH_BUFFER) <= hr * minDepPct + 1;
    const incomeBinds = Math.abs(e.mortgageNeeded - incomeMortgageMax) < Math.max(50, incomeMortgageMax * 0.001);
    let binding: "income" | "cash" | "both";
    if (cashFloorBinds && incomeBinds) binding = "both";
    else if (incomeBinds) binding = "income";
    else binding = "cash";
    const offer = hr * (1 + overbidPct);
    const overbidC = hr * overbidPct;
    const lb = calcLbtt(offer, buyerType);
    const ad = calcAds(offer, buyerType);
    const deposit = e.depositCashLocal;
    const mortgage = Math.max(0, hr - deposit);
    const totalCash = deposit + overbidC + lb + ad + legalFees;
    return {
      homeReportValue: hr,
      offerPrice: offer,
      mortgageAmount: mortgage,
      depositCash: deposit,
      depositPct: hr > 0 ? (deposit / hr) * 100 : 0,
      overbidCash: overbidC,
      lbtt: lb,
      ads: ad,
      fees: legalFees,
      totalCashNeeded: totalCash,
      cashRemaining: availableCash - totalCash,
      monthlyPayment: mortgage > 0 ? calculateMonthlyPayment(mortgage, interestRate, termYears) : 0,
      ltv: calculateLTV(mortgage, hr),
      binding,
    };
  };
  const maxOffer = solveMaxOffer();


  // ── Derive everything from final HR ──
  const offerPrice = homeReportValue * (1 + overbidPct);
  const mortgageAmount = homeReportValue * (1 - depositPct);
  const depositCash = homeReportValue * depositPct;
  const overbidCash = homeReportValue * overbidPct;
  const lbtt = calcLbtt(offerPrice, buyerType);
  const ads = calcAds(offerPrice, buyerType);
  const totalCashNeeded = depositCash + overbidCash + lbtt + ads + legalFees;
  const cashRemaining = availableCash - totalCashNeeded;
  const monthlyPayment = calculateMonthlyPayment(mortgageAmount, interestRate, termYears);
  const stressPayment = calculateMonthlyPayment(mortgageAmount, STRESS_RATE, termYears);
  const remaining = monthlyTakeHome - monthlyPayment - monthlyCommitments;
  const ltv = calculateLTV(mortgageAmount, homeReportValue);

  if (process.env.NODE_ENV !== "production") {
    console.group("[AyeHome] Affordability Engine");
    console.log("inputs", { ...input, totalIncome, monthlyTakeHome, availableCash, equity });
    console.log("ceilings", {
      income: Math.round(incomeCeilingHr),
      comfort: Math.round(comfortCeilingHr),
      cash: Math.round(cashCeilingHr),
      binding,
    });
    console.log("final", {
      HR: Math.round(homeReportValue),
      offer: Math.round(offerPrice),
      mortgage: Math.round(mortgageAmount),
      payment: Math.round(monthlyPayment),
      cashRemaining: Math.round(cashRemaining),
    });
    console.groupEnd();
  }

  return {
    ceilings: {
      income: incomeCeilingHr,
      comfort: comfortCeilingHr,
      cash: cashCeilingHr,
      binding,
    },
    final: {
      homeReportValue,
      maxHomeReportValue,
      offerPrice,
      mortgageAmount,
      depositCash,
      overbidCash,
      lbtt,
      ads,
      fees: legalFees,
      totalCashNeeded,
      cashRemaining,
      monthlyPayment,
      stressPayment,
      remaining,
      ltv,
      depositPct: depositPct * 100,
      incomeMultiple,
      monthlyTakeHome,
      totalIncome,
      availableCash,
      equity,
    },
    maxOffer,
    incomeMortgageMax,
  };
}


// ── Explore mode ───────────────────────────────────────────────
export function runExplore(params: {
  homeReport: number;
  depositPct: number;    // percentage, e.g. 5
  overbidPct: number;    // percentage, e.g. 5
  rate: number;
  term: number;
  savings: number;
  buyerType: BuyerType;
  legalFees?: number;
}): ExploreResult {
  const hr = clamp0(params.homeReport);
  const depPct = Math.max(0, params.depositPct);
  const overbidPctVal = Math.max(0, params.overbidPct);
  const rate = Math.max(0, params.rate);
  const term = Math.max(1, params.term);
  const savings = clamp0(params.savings);
  const legalFees = params.legalFees ?? getBuyerCosts(params.buyerType);

  const depositCash = Math.round(hr * (depPct / 100));
  const mortgageAmount = Math.max(0, hr - depositCash);
  const overbidCash = Math.round(hr * (overbidPctVal / 100));
  const offerPrice = hr + overbidCash;
  const ltv = calculateLTV(mortgageAmount, hr);
  const lbtt = calcLbtt(offerPrice, params.buyerType);
  const ads = calcAds(offerPrice, params.buyerType);
  const totalCashNeeded = depositCash + overbidCash + lbtt + ads + legalFees;
  const cashRemaining = savings - totalCashNeeded;
  const monthlyPayment = mortgageAmount > 0
    ? calculateMonthlyPayment(mortgageAmount, rate, term)
    : 0;
  const stressPayment = mortgageAmount > 0
    ? calculateMonthlyPayment(mortgageAmount, STRESS_RATE, term)
    : 0;

  return {
    homeReport: hr,
    offerPrice,
    mortgageAmount,
    depositCash,
    overbidCash,
    lbtt,
    ads,
    totalCashNeeded,
    cashRemaining,
    monthlyPayment,
    stressPayment,
    ltv,
    depPct,
    rate,
    term,
    savings,
    needMore: cashRemaining < 0 ? Math.abs(cashRemaining) : 0,
    ltvTooHigh: ltv > 95,
    lowBuffer: cashRemaining >= 0 && cashRemaining < 2000,
    fees: legalFees,
  };
}

// ── Reverse solve: target monthly payment → max Home Report value ──
// Bisection over HR ∈ [50k, 1.5M] using runExplore. Returns the highest HR
// whose monthly payment ≤ targetMonthly AND cashRemaining ≥ 0. Null when
// even the minimum HR (50k) overshoots the target or runs out of cash.
export function solveHomeReportFromMonthly(params: {
  targetMonthly: number;
  depositPct: number;   // percentage
  overbidPct: number;   // percentage
  rate: number;
  term: number;
  savings: number;
  buyerType: BuyerType;
  legalFees?: number;
  minHr?: number;
  maxHr?: number;
}): { homeReport: number; offerPrice: number; monthlyPayment: number; binding: "monthly" | "cash" } | null {
  const minHr = params.minHr ?? 50000;
  const maxHr = params.maxHr ?? 1500000;
  const target = Math.max(0, params.targetMonthly);
  if (target <= 0) return null;

  const evalAt = (hr: number) => runExplore({
    homeReport: hr,
    depositPct: params.depositPct,
    overbidPct: params.overbidPct,
    rate: params.rate,
    term: params.term,
    savings: params.savings,
    buyerType: params.buyerType,
    legalFees: params.legalFees,
  });

  // Feasible at minHr?
  const atMin = evalAt(minHr);
  if (atMin.monthlyPayment > target || atMin.cashRemaining < 0) return null;

  let lo = minHr;
  let hi = maxHr;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (hi - lo < 500) break;
    const e = evalAt(mid);
    if (e.monthlyPayment <= target && e.cashRemaining >= 0) lo = mid;
    else hi = mid;
  }
  const final = evalAt(lo);
  const binding: "monthly" | "cash" =
    Math.abs(final.monthlyPayment - target) < Math.abs(final.cashRemaining) ? "monthly" : "cash";
  return {
    homeReport: Math.round(lo),
    offerPrice: Math.round(final.offerPrice),
    monthlyPayment: Math.round(final.monthlyPayment),
    binding,
  };
}

// ── Single-source-of-truth purchase power ──
// Collapses the three internal ceilings into ONE number for the UI.
// Every user-facing surface (DECISION verdict, SCENARIO chip, SNAPSHOT
// buying power) MUST read from this — never recompute locally.
export interface PurchasePower {
  maxHomeReport: number;
  limitingFactor: "income" | "cash" | "debt";
  monthlyAtMax: number;
  mortgageAtMax: number;
  depositAtMax: number;
  cashRemainingAtMax: number;
  ltvAtMax: number;
}

export function getPurchasePower(
  r: AffordabilityResult,
  monthlyCommitments: number,
): PurchasePower {
  const mo = r.maxOffer;
  let limitingFactor: PurchasePower["limitingFactor"];
  if (mo.binding === "cash") limitingFactor = "cash";
  else if (mo.binding === "income" && monthlyCommitments > 0) limitingFactor = "debt";
  else limitingFactor = "income";
  return {
    maxHomeReport: Math.round(mo.homeReportValue),
    limitingFactor,
    monthlyAtMax: Math.round(mo.monthlyPayment),
    mortgageAtMax: Math.round(mo.mortgageAmount),
    depositAtMax: Math.round(mo.depositCash),
    cashRemainingAtMax: Math.round(mo.cashRemaining),
    ltvAtMax: mo.ltv,
  };
}

// ── Borrowing Capacity (informational only — NEVER used for YES/NO) ──
// What lenders would lend you based on income × multiple, after debt impact.
// Distinct from PurchasePower: BC ignores the Scottish Home Report + overbid
// reality, which is the point of showing both numbers side-by-side.
export interface BorrowingCapacity {
  amount: number;
  basis: string;
}

export function getBorrowingCapacity(r: AffordabilityResult): BorrowingCapacity {
  return {
    amount: Math.round(r.incomeMortgageMax),
    basis: "Based on income, savings and debt",
  };
}


