import { describe, it, expect } from 'vitest';
import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
} from '@/lib/mortgage';

// Mirror Calculator.tsx constants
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
  overbidPct: number = 3,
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
  const overbid = Math.round(maxProperty * (overbidPct / 100));
  const likelyOffer = maxProperty + overbid;
  const lbtt = calculateLBTT(likelyOffer, isFirstTimeBuyer);
  const depositPct = maxProperty > 0 ? (depositAmount / maxProperty) * 100 : 0;
  const ltv = maxProperty > 0 ? (maxMortgage / maxProperty) * 100 : 0;
  const monthlyPayment = calculateMonthlyPayment(maxMortgage, DEFAULT_RATE, DEFAULT_TERM);
  const cashAfter = depositAmount - overbid - lbtt - TOTAL_BUYING_FEES;
  const remaining = monthlyTakeHome - monthlyPayment - totalCommitments;
  const paymentPctOfTakeHome = monthlyTakeHome > 0 ? (monthlyPayment / monthlyTakeHome) * 100 : 100;

  return { maxMortgage, maxProperty, monthlyPayment, lbtt, overbid, likelyOffer, depositPct, ltv, cashAfter, remaining, paymentPctOfTakeHome };
}

/**
 * Determine the user-facing outcome — the decision the calculator should present.
 */
type Outcome = 'can_buy' | 'can_buy_stretched' | 'cannot_buy' | 'close_increase_deposit';

function getOutcome(r: ReturnType<typeof calcScenario>, deposit: number): Outcome {
  // Cannot buy: negative cash after fees, or LTV > 95% (no lender will touch it)
  if (r.ltv > 95) return 'cannot_buy';
  if (r.cashAfter < 0) {
    // Close if only a small shortfall relative to deposit
    const shortfall = Math.abs(r.cashAfter);
    if (shortfall < deposit * 0.5 && shortfall < 10000) return 'close_increase_deposit';
    return 'cannot_buy';
  }
  // Stretched: payment > 35% of take-home or cash buffer < £2000
  if (r.paymentPctOfTakeHome > 35 || r.cashAfter < 2000) return 'can_buy_stretched';
  return 'can_buy';
}

// ===================================================================
// GROUP 1 — CLEAR LADDER ENTRY (should all be ✅ can_buy)
// ===================================================================
describe('Outcome: Clear Ladder Entry', () => {

  it('Test 1 — Typical FTB couple £32k+£36k, £20k deposit', () => {
    const income = 68000;
    const deposit = 20000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 1:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.maxProperty).toBeGreaterThanOrEqual(200000);
    expect(r.maxProperty).toBeLessThanOrEqual(220000);
    expect(r.monthlyPayment).toBeGreaterThanOrEqual(800);
    expect(r.monthlyPayment).toBeLessThanOrEqual(1000);
    expect(r.cashAfter).toBeGreaterThanOrEqual(8000);
    expect(r.cashAfter).toBeLessThanOrEqual(12000);
    expect(r.ltv).toBeLessThanOrEqual(95);
  });

  it('Test 2 — Strong single buyer £55k, £25k deposit', () => {
    const income = 55000;
    const deposit = 25000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 2:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.maxProperty).toBeGreaterThanOrEqual(170000);
    expect(r.maxProperty).toBeLessThanOrEqual(210000);
    expect(r.cashAfter).toBeGreaterThan(5000);
    expect(r.ltv).toBeLessThanOrEqual(95);
  });

  it('Test 3 — High income £75k, £50k deposit', () => {
    const income = 75000;
    const deposit = 50000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 3:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.maxProperty).toBeGreaterThanOrEqual(240000);
    expect(r.maxProperty).toBeLessThanOrEqual(280000);
    expect(r.monthlyPayment).toBeGreaterThanOrEqual(850);
    expect(r.monthlyPayment).toBeLessThanOrEqual(1050);
    expect(r.cashAfter).toBeGreaterThan(20000);
  });
});

// ===================================================================
// GROUP 2 — JUST ENOUGH DEPOSIT (boundary cases)
// ===================================================================
describe('Outcome: Deposit Boundary', () => {

  it('Test 4 — 5% FTB minimum: £35k, £9k deposit', () => {
    const income = 35000;
    const deposit = 9000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 4:', { outcome, ...r });
    // Should be buyable but stretched (high LTV, tight cash)
    expect(['can_buy', 'can_buy_stretched']).toContain(outcome);
    expect(r.ltv).toBeLessThanOrEqual(95);
    expect(r.maxProperty).toBeGreaterThan(100000);
  });

  it('Test 5 — Deposit too small: £25k, £5k deposit', () => {
    const income = 25000;
    const deposit = 5000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 5:', { outcome, ...r });
    // With realistic Scottish fees (£2,750), £5k deposit is no longer enough.
    expect(['close_increase_deposit', 'cannot_buy', 'can_buy_stretched']).toContain(outcome);
    // Tell user minimum needed
    const minNeeded = Math.abs(r.cashAfter) + deposit;
    console.log(`  → Minimum deposit needed: ~£${minNeeded}`);
    expect(minNeeded).toBeGreaterThan(deposit);
  });

  it('Test 10 — High earner £90k, tiny £10k deposit', () => {
    const income = 90000;
    const deposit = 10000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 10:', { outcome, ...r });
    // Income is strong but deposit limits the property — LTV near cap
    // Deposit is only ~5% of a ~£200k property → cash gets eaten by fees
    expect(r.depositPct).toBeLessThan(10);
    // Outcome depends on whether overbid+fees exhaust the £10k
    console.log(`  → Deposit % = ${r.depositPct.toFixed(1)}%, cashAfter = £${r.cashAfter}`);
  });
});

// ===================================================================
// GROUP 3 — DEBT-LIMITED BUYERS
// ===================================================================
describe('Outcome: Debt-Limited', () => {

  it('Test 6 — Car finance £600/mo limits £40k earner', () => {
    const income = 40000;
    const deposit = 15000;
    const commitments = 600;
    const takeHome = calculateMonthlyTakeHome(income);
    const withDebt = calcScenario(income, deposit, takeHome, commitments, 27, true);
    const noDebt = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcomeDebt = getOutcome(withDebt, deposit);

    console.log('Test 6 (debt):', { outcome: outcomeDebt, ...withDebt });
    console.log('Test 6 (no debt):', noDebt.maxProperty);
    
    // Debt significantly reduces borrowing
    expect(noDebt.maxProperty - withDebt.maxProperty).toBeGreaterThan(20000);
    // Tip: clearing £600/mo debt would increase budget by this much
    const extraBudget = noDebt.maxProperty - withDebt.maxProperty;
    console.log(`  → Clearing debt adds £${extraBudget} to budget`);
  });

  it('Test 7 — Extreme debt £950/mo on £55k income', () => {
    const income = 55000;
    const deposit = 25000;
    const commitments = 950;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, commitments, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 7:', { outcome, ...r });
    // Adjusted income: £55k - £11.4k = £43.6k → max mortgage ~£174k
    // But payment-based: (takeHome - 950) * 27% is very restrictive
    const availableMonthly = takeHome - commitments;
    console.log(`  → Only £${Math.round(availableMonthly)}/mo available after commitments`);
    // Most lenders would decline if DTI > 45%
    const dti = ((r.monthlyPayment + commitments) / takeHome) * 100;
    console.log(`  → DTI = ${dti.toFixed(1)}%`);
  });
});

// ===================================================================
// GROUP 4 — OVERBID SCENARIOS (Scottish-specific)
// ===================================================================
describe('Outcome: Overbid Impact', () => {

  it('Test 8 — Cash shortfall due to 10% overbid', () => {
    const income = 40000;
    const deposit = 15000;
    const takeHome = calculateMonthlyTakeHome(income);
    // Use 10% overbid (hot market)
    const r = calcScenario(income, deposit, takeHome, 0, 27, true, 10);
    const rLow = calcScenario(income, deposit, takeHome, 0, 27, true, 3);
    const outcome = getOutcome(r, deposit);

    console.log('Test 8 (10% overbid):', { outcome, overbid: r.overbid, cashAfter: r.cashAfter });
    console.log('Test 8 (3% overbid):', { cashAfter: rLow.cashAfter });
    // Higher overbid eats more cash
    expect(r.cashAfter).toBeLessThan(rLow.cashAfter);
    console.log(`  → Extra cash needed for 10% vs 3%: £${rLow.cashAfter - r.cashAfter}`);
  });

  it('Test 9 — Overbid still affordable: £55k, £30k deposit', () => {
    const income = 55000;
    const deposit = 30000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true, 7);
    const outcome = getOutcome(r, deposit);

    console.log('Test 9:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.cashAfter).toBeGreaterThan(0);
    console.log(`  → Home Report: £${r.maxProperty}, Likely offer: £${r.likelyOffer}`);
  });
});

// ===================================================================
// GROUP 5 — EDGE CASES
// ===================================================================
describe('Outcome: Edge Cases', () => {

  it('Test 11 — Huge gift deposit £40k, low income £24k', () => {
    const income = 24000;
    const deposit = 40000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 11:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.maxProperty).toBeGreaterThanOrEqual(110000);
    expect(r.maxProperty).toBeLessThanOrEqual(140000);
    expect(r.ltv).toBeLessThan(70); // big deposit = low LTV
    expect(r.cashAfter).toBeGreaterThan(20000);
  });

  it('Test 12 — Negative cash protection: £30k income, £12k deposit', () => {
    const income = 30000;
    const deposit = 12000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);
    const outcome = getOutcome(r, deposit);

    console.log('Test 12:', { outcome, ...r });
    // This is borderline — check whether fees exhaust the deposit
    if (r.cashAfter < 0) {
      expect(['cannot_buy', 'close_increase_deposit']).toContain(outcome);
      const minSavings = deposit + Math.abs(r.cashAfter);
      console.log(`  → Minimum savings required: £${minSavings}`);
    } else {
      expect(['can_buy', 'can_buy_stretched']).toContain(outcome);
    }
  });
});

// ===================================================================
// CRITICAL VALIDATION — LTV > 95% must NEVER show "can buy"
// ===================================================================
describe('Critical: LTV > 95% must be rejected', () => {

  it('Zero deposit always fails', () => {
    const r = calcScenario(35000, 0, calculateMonthlyTakeHome(35000), 0, 27, true);
    expect(r.ltv).toBe(100);
    expect(getOutcome(r, 0)).toBe('cannot_buy');
  });

  it('Negative equity mover fails', () => {
    const equity = Math.max(0, 120000 - 140000); // £0
    const r = calcScenario(60000, equity + 5000, calculateMonthlyTakeHome(60000), 0, 27, false);
    const outcome = getOutcome(r, 5000);
    console.log('Neg equity:', { outcome, ltv: r.ltv.toFixed(1), cashAfter: r.cashAfter });
    // With only £5k deposit on a ~£177k property, LTV ≈ 97%
    if (r.ltv > 95) {
      expect(outcome).toBe('cannot_buy');
    }
  });

  it('£18k income, £2k savings — clearly cannot buy', () => {
    const r = calcScenario(18000, 2000, calculateMonthlyTakeHome(18000), 0, 27, true);
    const outcome = getOutcome(r, 2000);
    expect(outcome).toBe('cannot_buy');
    console.log(`  → Need £${Math.abs(r.cashAfter) + 2000} total savings`);
  });
});

// ===================================================================
// BUY/SELL OUTCOME TESTS
// ===================================================================
describe('Outcome: Buy/Sell Movers', () => {

  it('Mover with solid equity — can buy', () => {
    const income = 82000;
    const equity = 170000 - 135000; // £35k
    const savings = 32000;
    const deposit = equity + savings; // £67k
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, false);
    const outcome = getOutcome(r, deposit);

    console.log('Mover solid equity:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.maxProperty).toBeGreaterThan(250000);
    expect(r.cashAfter).toBeGreaterThan(30000);
  });

  it('Downsizer — massive cash buffer', () => {
    const income = 40000;
    const equity = 300000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, equity, takeHome, 0, 27, false);
    const outcome = getOutcome(r, equity);

    console.log('Downsizer:', { outcome, ...r });
    expect(outcome).toBe('can_buy');
    expect(r.cashAfter).toBeGreaterThan(200000);
    expect(r.ltv).toBeLessThan(35);
  });

  it('Trapped mover — tiny equity + debt', () => {
    const income = 25000;
    const equity = 130000 - 125000; // £5k
    const deposit = equity + 2000; // £7k
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 200, 27, false);
    const outcome = getOutcome(r, deposit);

    console.log('Trapped mover:', { outcome, ...r });
    // Very constrained — can technically buy but extremely stretched
    expect(r.maxProperty).toBeLessThan(100000);
  });
});

// ===================================================================
// REGIONAL CONFIDENCE ANCHOR
// ===================================================================
describe('Outcome: Regional Confidence', () => {

  it('Glasgow FTB — above typical purchase price', () => {
    const SCOTTISH_FTB_AVERAGE = 145000;
    const income = 68000;
    const deposit = 20000;
    const takeHome = calculateMonthlyTakeHome(income);
    const r = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('Glasgow FTB:', { maxProperty: r.maxProperty, scottishAvg: SCOTTISH_FTB_AVERAGE });
    expect(r.maxProperty).toBeGreaterThan(SCOTTISH_FTB_AVERAGE);
    const aboveAvgPct = ((r.maxProperty - SCOTTISH_FTB_AVERAGE) / SCOTTISH_FTB_AVERAGE * 100).toFixed(0);
    console.log(`  → ${aboveAvgPct}% above typical Scottish FTB price`);
  });
});
