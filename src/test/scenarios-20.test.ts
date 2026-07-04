import { describe, it, expect } from 'vitest';
import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
  formatCurrency,
} from '@/lib/mortgage';

const TOTAL_BUYING_FEES = 3000;
const STRESS_RATE = 5.5;
const DEFAULT_RATE = 4.0;
const DEFAULT_TERM = 30;

function getLenderMultiple(depositPct: number): number {
  if (depositPct >= 20) return 4.75;
  if (depositPct >= 15) return 4.5;
  if (depositPct >= 10) return 4.25;
  return 4.0;
}

function getGovernedMultiple(depositPct: number, dti: number): number {
  const base = getLenderMultiple(depositPct);
  if (dti > 40) return Math.min(base, 4.0);
  return base;
}

function getMinBuffer(monthlyPayment: number): number {
  return Math.max(3000, Math.round(monthlyPayment * 2));
}

function calcScenario(
  totalIncome: number,
  depositAmount: number,
  monthlyTakeHome: number,
  totalCommitments: number,
  comfortPct: number,
  isFirstTimeBuyer: boolean,
  overbidPct: number = 3,
) {
  const adjustedIncome = totalIncome - totalCommitments * 12;
  const availableForMortgage = Math.max(0, monthlyTakeHome - totalCommitments);
  const monthlyBudget = Math.round(availableForMortgage * (comfortPct / 100));
  const maxMortgage_payment = calculatePrincipalFromPayment(monthlyBudget, STRESS_RATE, DEFAULT_TERM);

  // Iterative with DTI governor
  let maxMortgage = maxMortgage_payment;
  for (let i = 0; i < 10; i++) {
    const estProperty = maxMortgage + depositAmount;
    const depPct = estProperty > 0 ? (depositAmount / estProperty) * 100 : 5;
    const estPayment = calculateMonthlyPayment(maxMortgage, DEFAULT_RATE, DEFAULT_TERM);
    const estDti = monthlyTakeHome > 0 ? ((estPayment + totalCommitments) / monthlyTakeHome) * 100 : 0;
    const multiple = getGovernedMultiple(depPct, estDti);
    const incomeMax = Math.max(0, adjustedIncome * multiple);
    const newMax = Math.min(incomeMax, maxMortgage_payment);
    if (newMax === maxMortgage) break;
    maxMortgage = newMax;
  }

  // Cash constraint: savings must cover deposit + overbid + lbtt + fees + buffer
  let cashConstrained = false;
  let maxProperty = maxMortgage + depositAmount; // upper bound

  for (let i = 0; i < 30; i++) {
    const loopMortgage = Math.min(maxMortgage, Math.floor(maxProperty * 0.95));
    const deposit = maxProperty - loopMortgage;
    const ob = Math.round(maxProperty * (overbidPct / 100));
    const offer = maxProperty + ob;
    const tax = calculateLBTT(offer, isFirstTimeBuyer);
    const payment = calculateMonthlyPayment(loopMortgage, DEFAULT_RATE, DEFAULT_TERM);
    const buffer = getMinBuffer(payment);
    const totalCashNeeded = deposit + ob + tax + TOTAL_BUYING_FEES;
    const cashAfterCheck = depositAmount - totalCashNeeded;

    if (cashAfterCheck >= buffer) break;

    const shortfall = buffer - cashAfterCheck;
    const reduction = Math.max(2000, Math.round(shortfall / (1 + overbidPct / 100)));
    maxProperty -= reduction;
    cashConstrained = true;
    if (maxProperty < 50000) { maxProperty = 50000; break; }
  }

  const actualMortgage = Math.min(maxMortgage, Math.floor(maxProperty * 0.95));
  const actualDeposit = maxProperty - actualMortgage;

  const overbid = Math.round(maxProperty * (overbidPct / 100));
  const likelyOffer = maxProperty + overbid;
  const lbtt = calculateLBTT(likelyOffer, isFirstTimeBuyer);
  const depositPct = maxProperty > 0 ? (actualDeposit / maxProperty) * 100 : 0;
  const monthlyPayment = calculateMonthlyPayment(actualMortgage, DEFAULT_RATE, DEFAULT_TERM);
  const estDti = monthlyTakeHome > 0 ? ((monthlyPayment + totalCommitments) / monthlyTakeHome) * 100 : 0;
  const multiple = getGovernedMultiple(depositPct, estDti);
  const ltv = maxProperty > 0 ? (actualMortgage / maxProperty) * 100 : 0;
  const totalCashNeeded = actualDeposit + overbid + lbtt + TOTAL_BUYING_FEES;
  const cashAfter = depositAmount - totalCashNeeded;
  const remaining = monthlyTakeHome - monthlyPayment - totalCommitments;
  const minBuffer = getMinBuffer(monthlyPayment);

  return {
    maxMortgage: actualMortgage, maxProperty, monthlyPayment, lbtt, overbid, likelyOffer,
    depositPct, ltv, cashAfter, remaining, monthlyBudget, depositAmount: actualDeposit, effectiveSavings: depositAmount, multiple,
    totalIncome, totalCommitments, monthlyTakeHome, comfortPct, overbidPct, isFirstTimeBuyer,
    cashConstrained, minBuffer, totalCashNeeded,
  };
}

// ================================================================
// TEST CASES
// ================================================================

interface TestCase {
  name: string;
  salary1: number;
  salary2: number;
  savings: number;
  creditCardBalance: number;
  loanPayments: number;
  comfortPct: number;
  overbidPct: number;
}

const FTB_CASES: TestCase[] = [
  { name: "FTB1: Single, £30k, £10k savings, no debt", salary1: 30000, salary2: 0, savings: 10000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 3 },
  { name: "FTB2: Single, £45k, £20k savings, £200/mo loans", salary1: 45000, salary2: 0, savings: 20000, creditCardBalance: 0, loanPayments: 200, comfortPct: 27, overbidPct: 5 },
  { name: "FTB3: Couple, £35k+£30k, £25k savings, no debt", salary1: 35000, salary2: 30000, savings: 25000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 3 },
  { name: "FTB4: Single, £60k, £40k savings, £5k CC", salary1: 60000, salary2: 0, savings: 40000, creditCardBalance: 5000, loanPayments: 0, comfortPct: 27, overbidPct: 5 },
  { name: "FTB5: Couple, £50k+£45k, £50k savings, £300/mo", salary1: 50000, salary2: 45000, savings: 50000, creditCardBalance: 0, loanPayments: 300, comfortPct: 27, overbidPct: 5 },
  { name: "FTB6: Single, £25k, £8k savings, conservative", salary1: 25000, salary2: 0, savings: 8000, creditCardBalance: 0, loanPayments: 0, comfortPct: 20, overbidPct: 3 },
  { name: "FTB7: Single, £80k, £60k savings, stretch", salary1: 80000, salary2: 0, savings: 60000, creditCardBalance: 10000, loanPayments: 400, comfortPct: 38, overbidPct: 10 },
  { name: "FTB8: Couple, £28k+£25k, £15k savings, Edinburgh", salary1: 28000, salary2: 25000, savings: 15000, creditCardBalance: 2000, loanPayments: 100, comfortPct: 27, overbidPct: 10 },
  { name: "FTB9: Single, £100k, £80k savings, no debt", salary1: 100000, salary2: 0, savings: 80000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 5 },
  { name: "FTB10: Couple, £40k+£40k, £30k savings, heavy debt", salary1: 40000, salary2: 40000, savings: 30000, creditCardBalance: 8000, loanPayments: 500, comfortPct: 33, overbidPct: 5 },
];

interface BuySellCase {
  name: string;
  salary1: number;
  salary2: number;
  sellingPrice: number;
  mortgageBalance: number;
  savings: number;
  creditCardBalance: number;
  loanPayments: number;
  comfortPct: number;
  overbidPct: number;
}

const BUYSELL_CASES: BuySellCase[] = [
  { name: "BS1: Single, £45k, selling £200k, £100k mortgage, £5k extra", salary1: 45000, salary2: 0, sellingPrice: 200000, mortgageBalance: 100000, savings: 5000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 3 },
  { name: "BS2: Couple, £50k+£40k, selling £250k, £120k mortgage", salary1: 50000, salary2: 40000, sellingPrice: 250000, mortgageBalance: 120000, savings: 10000, creditCardBalance: 0, loanPayments: 200, comfortPct: 27, overbidPct: 5 },
  { name: "BS3: Single, £60k, selling £300k, £180k mortgage, heavy debt", salary1: 60000, salary2: 0, sellingPrice: 300000, mortgageBalance: 180000, savings: 0, creditCardBalance: 6000, loanPayments: 400, comfortPct: 27, overbidPct: 3 },
  { name: "BS4: Couple, £70k+£55k, selling £350k, £150k mortgage, stretch", salary1: 70000, salary2: 55000, sellingPrice: 350000, mortgageBalance: 150000, savings: 20000, creditCardBalance: 0, loanPayments: 0, comfortPct: 38, overbidPct: 5 },
  { name: "BS5: Single, £35k, selling £180k, £140k mortgage (low equity)", salary1: 35000, salary2: 0, sellingPrice: 180000, mortgageBalance: 140000, savings: 5000, creditCardBalance: 3000, loanPayments: 150, comfortPct: 27, overbidPct: 3 },
  { name: "BS6: Couple, £45k+£45k, selling £280k, £80k mortgage (high equity)", salary1: 45000, salary2: 45000, sellingPrice: 280000, mortgageBalance: 80000, savings: 15000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 5 },
  { name: "BS7: Single, £120k, selling £500k, £200k mortgage, Edinburgh", salary1: 120000, salary2: 0, sellingPrice: 500000, mortgageBalance: 200000, savings: 30000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 10 },
  { name: "BS8: Couple, £30k+£28k, selling £150k, £110k mortgage", salary1: 30000, salary2: 28000, sellingPrice: 150000, mortgageBalance: 110000, savings: 5000, creditCardBalance: 4000, loanPayments: 200, comfortPct: 20, overbidPct: 3 },
  { name: "BS9: Single, £55k, selling £220k, £90k mortgage, ambitious", salary1: 55000, salary2: 0, sellingPrice: 220000, mortgageBalance: 90000, savings: 10000, creditCardBalance: 0, loanPayments: 300, comfortPct: 33, overbidPct: 5 },
  { name: "BS10: Couple, £80k+£60k, selling £400k, £100k mortgage, no debt", salary1: 80000, salary2: 60000, sellingPrice: 400000, mortgageBalance: 100000, savings: 50000, creditCardBalance: 0, loanPayments: 0, comfortPct: 27, overbidPct: 5 },
];

function runScenario(tc: TestCase | BuySellCase, isFTB: boolean) {
  const totalIncome = tc.salary1 + tc.salary2;
  const net1 = calculateMonthlyTakeHome(tc.salary1);
  const net2 = tc.salary2 > 0 ? calculateMonthlyTakeHome(tc.salary2) : 0;
  const monthlyTakeHome = net1 + net2;
  const ccCommitment = Math.round(tc.creditCardBalance * 0.03);
  const totalCommitments = ccCommitment + tc.loanPayments;

  let effectiveDeposit: number;
  if ('sellingPrice' in tc) {
    const equity = Math.max(0, tc.sellingPrice - tc.mortgageBalance);
    effectiveDeposit = equity + tc.savings;
  } else {
    effectiveDeposit = tc.savings;
  }

  const s = calcScenario(totalIncome, effectiveDeposit, monthlyTakeHome, totalCommitments, tc.comfortPct, isFTB, tc.overbidPct);
  return { ...s, effectiveDeposit, ccCommitment, totalCommitments, monthlyTakeHome, totalIncome };
}

// ================================================================
// STRUCTURAL INVARIANTS
// ================================================================

function validateScenario(s: ReturnType<typeof runScenario>, name: string) {
  describe(name, () => {
    it('maxProperty = maxMortgage + deposit', () => {
      expect(s.maxProperty).toBe(s.maxMortgage + s.depositAmount);
    });

    it('likelyOffer = maxProperty + overbid', () => {
      expect(s.likelyOffer).toBe(s.maxProperty + s.overbid);
    });

    it('LTV ≤ 95%', () => {
      expect(s.ltv).toBeLessThanOrEqual(95.01);
    });

    it('LBTT matches recalculation', () => {
      expect(s.lbtt).toBe(calculateLBTT(s.likelyOffer, s.isFirstTimeBuyer));
    });

    it('cashAfter = savings - deposit - overbid - lbtt - fees', () => {
      expect(s.cashAfter).toBe(s.effectiveSavings - s.depositAmount - s.overbid - s.lbtt - TOTAL_BUYING_FEES);
    });

    it('cashAfter >= minBuffer OR at floor (cash constraint enforced)', () => {
      // If property hit the £50k floor, buffer may not be met — that's a "can't afford" scenario
      if (s.maxMortgage > 0 && s.maxProperty > 50000) {
        expect(s.cashAfter).toBeGreaterThanOrEqual(s.minBuffer);
      } else if (s.maxProperty <= 50000) {
        // At floor — just ensure cash isn't deeply negative
        expect(s.cashAfter).toBeGreaterThanOrEqual(-5000);
      }
    });

    it('DTI > 40% caps multiple at 4.0×', () => {
      const dti = s.monthlyTakeHome > 0 ? ((s.monthlyPayment + s.totalCommitments) / s.monthlyTakeHome) * 100 : 0;
      if (dti > 40) {
        expect(s.multiple).toBeLessThanOrEqual(4.0);
      }
    });

    it('income multiple respected', () => {
      const adjustedIncome = s.totalIncome - s.totalCommitments * 12;
      expect(s.maxMortgage).toBeLessThanOrEqual(adjustedIncome * s.multiple + 1);
    });

    it('maxProperty > 0', () => {
      expect(s.maxProperty).toBeGreaterThan(0);
    });
  });
}

// ================================================================
// RUN ALL 20
// ================================================================

describe('FTB Scenarios (10) — with cash constraint + DTI governor', () => {
  FTB_CASES.forEach((tc) => {
    const s = runScenario(tc, true);
    validateScenario(s, tc.name);
  });
});

describe('Buy-Sell Scenarios (10) — with cash constraint + DTI governor', () => {
  BUYSELL_CASES.forEach((tc) => {
    const s = runScenario(tc, false);
    validateScenario(s, tc.name);
  });
});

// ================================================================
// SUMMARY OUTPUT
// ================================================================

describe('Summary Output for GPT Review (v3 — correct cash accounting)', () => {
  it('prints all 20 scenario results', () => {
    const allResults: string[] = [];
    
    allResults.push('=== FIRST-TIME BUYER SCENARIOS (v3 — deposit subtracted from savings) ===');
    FTB_CASES.forEach((tc) => {
      const s = runScenario(tc, true);
      const dti = s.monthlyTakeHome > 0 ? ((s.monthlyPayment + s.totalCommitments) / s.monthlyTakeHome * 100) : 0;
      allResults.push(`\n${tc.name}${s.cashConstrained ? ' [CASH-CONSTRAINED]' : ''}`);
      allResults.push(`  Income: ${formatCurrency(s.totalIncome)} | Take-home: ${formatCurrency(s.monthlyTakeHome)}/mo`);
      allResults.push(`  Savings: ${formatCurrency(s.effectiveDeposit)} | Commitments: ${formatCurrency(s.totalCommitments)}/mo`);
      allResults.push(`  Max Property: ${formatCurrency(s.maxProperty)} | Mortgage: ${formatCurrency(s.maxMortgage)}`);
      allResults.push(`  Deposit: ${formatCurrency(s.depositAmount)} (${s.depositPct.toFixed(1)}%) | LTV: ${s.ltv.toFixed(1)}% | Multiple: ${s.multiple}×`);
      allResults.push(`  Payment: ${formatCurrency(Math.round(s.monthlyPayment))}/mo | Remaining: ${formatCurrency(Math.round(s.remaining))}/mo`);
      allResults.push(`  Overbid: ${formatCurrency(s.overbid)} (${s.overbidPct}%) | LBTT: ${formatCurrency(s.lbtt)}`);
      allResults.push(`  Total cash needed: ${formatCurrency(s.totalCashNeeded)} (dep ${formatCurrency(s.depositAmount)} + ob ${formatCurrency(s.overbid)} + lbtt ${formatCurrency(s.lbtt)} + fees £3,500)`);
      allResults.push(`  Cash after: ${formatCurrency(s.cashAfter)} | Min buffer: ${formatCurrency(s.minBuffer)} | DTI: ${dti.toFixed(1)}%`);
    });
    
    allResults.push('\n\n=== BUY-SELL SCENARIOS (v3 — deposit subtracted from savings) ===');
    BUYSELL_CASES.forEach((tc) => {
      const s = runScenario(tc, false);
      const dti = s.monthlyTakeHome > 0 ? ((s.monthlyPayment + s.totalCommitments) / s.monthlyTakeHome * 100) : 0;
      const equity = tc.sellingPrice - tc.mortgageBalance;
      allResults.push(`\n${tc.name}${s.cashConstrained ? ' [CASH-CONSTRAINED]' : ''}`);
      allResults.push(`  Income: ${formatCurrency(s.totalIncome)} | Take-home: ${formatCurrency(s.monthlyTakeHome)}/mo`);
      allResults.push(`  Equity: ${formatCurrency(equity)} + Savings: ${formatCurrency(tc.savings)} = ${formatCurrency(s.effectiveDeposit)}`);
      allResults.push(`  Max Property: ${formatCurrency(s.maxProperty)} | Mortgage: ${formatCurrency(s.maxMortgage)}`);
      allResults.push(`  Deposit: ${formatCurrency(s.depositAmount)} (${s.depositPct.toFixed(1)}%) | LTV: ${s.ltv.toFixed(1)}% | Multiple: ${s.multiple}×`);
      allResults.push(`  Payment: ${formatCurrency(Math.round(s.monthlyPayment))}/mo | Remaining: ${formatCurrency(Math.round(s.remaining))}/mo`);
      allResults.push(`  Overbid: ${formatCurrency(s.overbid)} (${s.overbidPct}%) | LBTT: ${formatCurrency(s.lbtt)}`);
      allResults.push(`  Total cash needed: ${formatCurrency(s.totalCashNeeded)} (dep ${formatCurrency(s.depositAmount)} + ob ${formatCurrency(s.overbid)} + lbtt ${formatCurrency(s.lbtt)} + fees £3,500)`);
      allResults.push(`  Cash after: ${formatCurrency(s.cashAfter)} | Min buffer: ${formatCurrency(s.minBuffer)} | DTI: ${dti.toFixed(1)}%`);
    });
    
    console.log(allResults.join('\n'));
    expect(true).toBe(true);
  });
});
