import { describe, it, expect } from 'vitest';
import {
  calculateLBTT,
  calculateMonthlyPayment,
  calculateMonthlyTakeHome,
  calculatePrincipalFromPayment,
} from '@/lib/mortgage';

// ── Constants mirroring Calculator.tsx ──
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

function calcScenario(
  totalIncome: number,
  depositAmount: number,
  monthlyTakeHome: number,
  totalCommitments: number,
  comfortPct: number,
  isFirstTimeBuyer: boolean,
  overbidPct: number = 5,
) {
  const adjustedIncome = totalIncome - totalCommitments * 12;
  const availableForMortgage = Math.max(0, monthlyTakeHome - totalCommitments);
  const monthlyBudget = Math.round(availableForMortgage * (comfortPct / 100));
  const maxMortgage_payment = calculatePrincipalFromPayment(monthlyBudget, STRESS_RATE, DEFAULT_TERM);

  let maxMortgage = maxMortgage_payment;
  for (let i = 0; i < 5; i++) {
    const estProperty = maxMortgage + depositAmount;
    const depPct = estProperty > 0 ? (depositAmount / estProperty) * 100 : 5;
    const multiple = getLenderMultiple(depPct);
    const incomeMax = Math.max(0, adjustedIncome * multiple);
    const newMax = Math.min(incomeMax, maxMortgage_payment);
    if (newMax === maxMortgage) break;
    maxMortgage = newMax;
  }

  const maxProperty = maxMortgage + depositAmount;
  return { maxProperty, maxMortgage };
}

/** Mirror findAffordable from Calculator.tsx — uses Math.ceil + LTV cap */
function findAffordable(
  maxHR: number,
  savings: number,
  overbidPct: number,
  isFirstTimeBuyer: boolean,
): { hr: number; depPct: number } {
  const MIN_BUFFER = 3000;
  let best: { hr: number; depPct: number; buffer: number } | null = null;

  for (let hr = maxHR; hr >= 50000; hr -= 5000) {
    for (const pct of [10, 15, 20, 5]) {
      const depCash = Math.ceil(hr * (pct / 100));
      const mortgageCheck = hr - depCash;
      const ltvCheck = hr > 0 ? (mortgageCheck / hr) * 100 : 0;
      if (ltvCheck > 95) continue;
      const overbidCash = Math.round(hr * (overbidPct / 100));
      const offer = hr + overbidCash;
      const lbtt = calculateLBTT(offer, isFirstTimeBuyer);
      const totalNeeded = depCash + overbidCash + lbtt + TOTAL_BUYING_FEES;
      const buffer = savings - totalNeeded;

      if (buffer >= MIN_BUFFER) return { hr, depPct: pct };
      if (buffer >= 0 && (!best || hr > best.hr || (hr === best.hr && buffer > best.buffer))) {
        best = { hr, depPct: pct, buffer };
      }
    }
  }
  return best ? { hr: best.hr, depPct: best.depPct } : { hr: 50000, depPct: 5 };
}

function calcExplore(
  hr: number,
  depPct: number,
  overbidPct: number,
  savings: number,
  isFirstTimeBuyer: boolean,
  rate = DEFAULT_RATE,
  term = DEFAULT_TERM,
) {
  const depositCash = Math.ceil(hr * (depPct / 100));
  const mortgageAmount = Math.max(0, hr - depositCash);
  const ltv = hr > 0 ? (mortgageAmount / hr) * 100 : 0;
  const overbidCash = Math.round(hr * (overbidPct / 100));
  const offerPrice = hr + overbidCash;
  const lbtt = calculateLBTT(offerPrice, isFirstTimeBuyer);
  const totalCashNeeded = depositCash + overbidCash + lbtt + TOTAL_BUYING_FEES;
  const cashRemaining = savings - totalCashNeeded;
  const payment = mortgageAmount > 0 ? calculateMonthlyPayment(mortgageAmount, rate, term) : 0;

  return {
    homeReport: hr, offerPrice, depositCash, overbidCash, mortgageAmount,
    ltv, lbtt, totalCashNeeded, cashRemaining, payment, depPct,
  };
}

function runFullFlow(opts: {
  salary1: number;
  salary2?: number;
  savings: number;
  commitments?: number;
  ftb: boolean;
  overbidPct?: number;
  comfortPct?: number;
}) {
  const {
    salary1, salary2 = 0, savings, commitments = 0,
    ftb, overbidPct = 5, comfortPct = 27,
  } = opts;

  const totalIncome = salary1 + salary2;
  const net1 = calculateMonthlyTakeHome(salary1);
  const net2 = salary2 > 0 ? calculateMonthlyTakeHome(salary2) : 0;
  const monthlyTakeHome = net1 + net2;

  const core = calcScenario(totalIncome, savings, monthlyTakeHome, commitments, comfortPct, ftb, overbidPct);
  const { hr, depPct } = findAffordable(core.maxProperty, savings, overbidPct, ftb);
  const explore = calcExplore(hr, depPct, overbidPct, savings, ftb);

  return { core, hr, depPct, explore, monthlyTakeHome };
}

// ══════════════════════════════════════════════════════
// STRESS TESTS
// ══════════════════════════════════════════════════════

describe('Test 1 — Typical FTB (£35k, £20k)', () => {
  const r = runFullFlow({ salary1: 35000, savings: 20000, ftb: true });

  it('HR ≥ £100k', () => expect(r.hr).toBeGreaterThanOrEqual(100000));
  it('HR ≤ £145k', () => expect(r.hr).toBeLessThanOrEqual(145000));
  it('deposit ≥ 5%', () => expect(r.depPct).toBeGreaterThanOrEqual(5));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('cash remaining ≥ 0', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(0));
  it('monthly payment £400–£700', () => {
    expect(r.explore.payment).toBeGreaterThan(400);
    expect(r.explore.payment).toBeLessThan(700);
  });
});

describe('Test 2 — Small Deposit Edge (£30k, £8k)', () => {
  const r = runFullFlow({ salary1: 30000, savings: 8000, ftb: true });

  it('HR ≥ £50k', () => expect(r.hr).toBeGreaterThanOrEqual(50000));
  it('HR ≤ £100k', () => expect(r.hr).toBeLessThanOrEqual(100000));
  it('deposit = 5%', () => expect(r.depPct).toBe(5));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  // With very low savings, negative cash is acceptable (floor scenario)
  it('cash remaining > -£2000', () => expect(r.explore.cashRemaining).toBeGreaterThan(-2000));
});

describe('Test 3 — Strong Couple (£32k+£36k, £20k)', () => {
  // £20k savings limits how high HR can go even with strong income
  const r = runFullFlow({ salary1: 32000, salary2: 36000, savings: 20000, ftb: true });

  it('HR ≥ £100k (savings-limited)', () => expect(r.hr).toBeGreaterThanOrEqual(100000));
  it('HR ≤ £200k', () => expect(r.hr).toBeLessThanOrEqual(200000));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('cash remaining ≥ 0', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(0));
  it('monthly payment < £1200', () => expect(r.explore.payment).toBeLessThan(1200));
});

describe('Test 4 — High Debt (£55k, £25k, £950/mo)', () => {
  const r = runFullFlow({ salary1: 55000, savings: 25000, commitments: 950, ftb: true });

  it('HR ≥ £80k', () => expect(r.hr).toBeGreaterThanOrEqual(80000));
  it('HR ≤ £160k', () => expect(r.hr).toBeLessThanOrEqual(160000));
  it('cash remaining ≥ 0', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(0));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
});

describe('Test 5 — Gift Deposit (£24k, £40k savings)', () => {
  const r = runFullFlow({ salary1: 24000, savings: 40000, ftb: true });

  it('HR ≥ £90k', () => expect(r.hr).toBeGreaterThanOrEqual(90000));
  it('HR ≤ £130k', () => expect(r.hr).toBeLessThanOrEqual(130000));
  it('deposit ≥ 10%', () => expect(r.depPct).toBeGreaterThanOrEqual(10));
  it('cash remaining ≥ £3000', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(3000));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
});

describe('Test 6 — High Earner Low Savings (£90k, £10k)', () => {
  const r = runFullFlow({ salary1: 90000, savings: 10000, ftb: true });

  it('HR ≤ £250k (savings-limited)', () => expect(r.hr).toBeLessThanOrEqual(250000));
  it('deposit = 5%', () => expect(r.depPct).toBe(5));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('cash remaining ≥ 0', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(0));
});

describe('Test 7 — Overbid Stress (£40k, £15k, 10% overbid)', () => {
  const r = runFullFlow({ salary1: 40000, savings: 15000, ftb: true, overbidPct: 10 });

  it('HR ≥ £50k', () => expect(r.hr).toBeGreaterThanOrEqual(50000));
  it('HR ≤ £140k', () => expect(r.hr).toBeLessThanOrEqual(140000));
  it('cash remaining ≥ 0', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(0));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('mortgage unchanged when overbid changes', () => {
    const at5 = calcExplore(r.hr, r.depPct, 5, 15000, true);
    const at10 = calcExplore(r.hr, r.depPct, 10, 15000, true);
    expect(at10.mortgageAmount).toBe(at5.mortgageAmount);
  });
});

describe('Test 8 — Low Income Floor (£18k, £2k)', () => {
  const r = runFullFlow({ salary1: 18000, savings: 2000, ftb: true });

  it('HR = £50k (floor)', () => expect(r.hr).toBe(50000));
  it('deposit = 5%', () => expect(r.depPct).toBe(5));
  it('cash remaining is negative (cannot afford)', () => expect(r.explore.cashRemaining).toBeLessThan(0));
});

describe('Test 9 — High Equity Mover (£40k, £300k equity)', () => {
  const r = runFullFlow({ salary1: 40000, savings: 300000, ftb: false });

  it('HR ≥ £150k', () => expect(r.hr).toBeGreaterThanOrEqual(150000));
  it('cash remaining ≥ £3000', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(3000));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('LBTT uses non-FTB bands', () => {
    const nonFtbLbtt = calculateLBTT(r.explore.offerPrice, false);
    expect(r.explore.lbtt).toBe(nonFtbLbtt);
  });
});

describe('Test 10 — Perfect Benchmark (£50k+£50k, £50k)', () => {
  // £100k combined income → high maxProperty, but £50k savings limits affordable HR
  const r = runFullFlow({ salary1: 50000, salary2: 50000, savings: 50000, ftb: true });

  it('HR ≥ £220k', () => expect(r.hr).toBeGreaterThanOrEqual(220000));
  it('HR ≤ £380k', () => expect(r.hr).toBeLessThanOrEqual(380000));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('cash remaining ≥ £3000', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(3000));
  it('monthly payment < £1800', () => expect(r.explore.payment).toBeLessThan(1800));
});

describe('Bonus — Scottish Nightmare (£45k, £25k, 15% overbid)', () => {
  const r = runFullFlow({ salary1: 45000, savings: 25000, ftb: true, overbidPct: 15 });

  it('HR ≥ £50k', () => expect(r.hr).toBeGreaterThanOrEqual(50000));
  it('HR ≤ £150k', () => expect(r.hr).toBeLessThanOrEqual(150000));
  it('cash remaining ≥ 0', () => expect(r.explore.cashRemaining).toBeGreaterThanOrEqual(0));
  it('LTV ≤ 95%', () => expect(r.explore.ltv).toBeLessThanOrEqual(95));
  it('overbid > deposit when overbid% > dep%', () => {
    if (r.depPct < 15) {
      expect(r.explore.overbidCash).toBeGreaterThan(r.explore.depositCash);
    }
  });
  it('mortgage unchanged when overbid changes', () => {
    const at5 = calcExplore(r.hr, r.depPct, 5, 25000, true);
    const at15 = calcExplore(r.hr, r.depPct, 15, 25000, true);
    expect(at15.mortgageAmount).toBe(at5.mortgageAmount);
  });
});

// ── Universal invariants ──
describe('Universal Rules — Scottish Lending Invariants', () => {
  const scenarios = [
    { name: 'T1', ...runFullFlow({ salary1: 35000, savings: 20000, ftb: true }) },
    { name: 'T5', ...runFullFlow({ salary1: 24000, savings: 40000, ftb: true }) },
    { name: 'T9', ...runFullFlow({ salary1: 40000, savings: 300000, ftb: false }) },
    { name: 'T10', ...runFullFlow({ salary1: 50000, salary2: 50000, savings: 50000, ftb: true }) },
  ];

  for (const s of scenarios) {
    it(`${s.name}: mortgage = HR - deposit`, () => {
      expect(s.explore.mortgageAmount).toBe(s.explore.homeReport - s.explore.depositCash);
    });
    it(`${s.name}: offer = HR + overbid`, () => {
      expect(s.explore.offerPrice).toBe(s.explore.homeReport + s.explore.overbidCash);
    });
    it(`${s.name}: totalCash = dep + overbid + lbtt + fees`, () => {
      expect(s.explore.totalCashNeeded).toBe(
        s.explore.depositCash + s.explore.overbidCash + s.explore.lbtt + TOTAL_BUYING_FEES
      );
    });
    it(`${s.name}: LTV ≤ 95%`, () => {
      expect(s.explore.ltv).toBeLessThanOrEqual(95);
    });
  }
});
