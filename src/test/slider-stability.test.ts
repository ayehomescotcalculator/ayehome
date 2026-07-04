import { describe, it, expect } from 'vitest';
import { calculateLBTT, calculateMonthlyPayment } from '@/lib/mortgage';

const TOTAL_BUYING_FEES = 3000;

/**
 * Mirror the explore calculation from Calculator.tsx.
 * Strict Scottish rules: lenders lend against HR only, overbid is cash.
 */
function calcExplore(
  savings: number,
  homeReport: number,
  depositPct: number,
  overbidPct: number,
  rate: number,
  term: number,
  isFirstTimeBuyer: boolean,
) {
  const depositCash = Math.round(homeReport * (depositPct / 100));
  const mortgageAmount = Math.max(0, homeReport - depositCash);
  const ltv = homeReport > 0 ? (mortgageAmount / homeReport) * 100 : 0;
  const overbidCash = Math.round(homeReport * (overbidPct / 100));
  const offerPrice = homeReport + overbidCash;
  const lbtt = calculateLBTT(offerPrice, isFirstTimeBuyer);
  const totalCashNeeded = depositCash + overbidCash + lbtt + TOTAL_BUYING_FEES;
  const cashRemaining = savings - totalCashNeeded;
  const payment = mortgageAmount > 0 ? calculateMonthlyPayment(mortgageAmount, rate, term) : 0;

  return {
    homeReport, offerPrice, depositCash, overbidCash, mortgageAmount,
    ltv, lbtt, totalCashNeeded, cashRemaining, payment,
  };
}

// ===================================================================
// SLIDER STABILITY: each slider changes only what it should
// ===================================================================

describe('Slider Stability: Overbid change', () => {
  const savings = 30000;
  const hr = 213029;
  const base = calcExplore(savings, hr, 8, 5, 4, 30, true);
  const changed = calcExplore(savings, hr, 8, 10, 4, 30, true);

  it('offer price increases', () => {
    expect(changed.offerPrice).toBeGreaterThan(base.offerPrice);
  });
  it('overbid cash increases', () => {
    expect(changed.overbidCash).toBeGreaterThan(base.overbidCash);
  });
  it('LBTT increases', () => {
    expect(changed.lbtt).toBeGreaterThanOrEqual(base.lbtt);
  });
  it('cash remaining decreases', () => {
    expect(changed.cashRemaining).toBeLessThan(base.cashRemaining);
  });
  it('mortgage does NOT change', () => {
    expect(changed.mortgageAmount).toBe(base.mortgageAmount);
  });
  it('monthly payment does NOT change', () => {
    expect(changed.payment).toBe(base.payment);
  });
  it('LTV does NOT change', () => {
    expect(changed.ltv).toBe(base.ltv);
  });
});

describe('Slider Stability: Deposit change', () => {
  const savings = 30000;
  const hr = 213029;
  const base = calcExplore(savings, hr, 8, 5, 4, 30, true);
  const changed = calcExplore(savings, hr, 15, 5, 4, 30, true);

  it('mortgage decreases', () => {
    expect(changed.mortgageAmount).toBeLessThan(base.mortgageAmount);
  });
  it('LTV decreases', () => {
    expect(changed.ltv).toBeLessThan(base.ltv);
  });
  it('monthly payment decreases', () => {
    expect(changed.payment).toBeLessThan(base.payment);
  });
  it('cash remaining decreases (more cash used for deposit)', () => {
    expect(changed.cashRemaining).toBeLessThan(base.cashRemaining);
  });
  it('offer price does NOT change', () => {
    expect(changed.offerPrice).toBe(base.offerPrice);
  });
  it('LBTT does NOT change', () => {
    expect(changed.lbtt).toBe(base.lbtt);
  });
});

describe('Slider Stability: Home Report change', () => {
  const savings = 30000;
  const base = calcExplore(savings, 213000, 8, 5, 4, 30, true);
  const changed = calcExplore(savings, 300000, 8, 5, 4, 30, true);

  it('mortgage increases', () => {
    expect(changed.mortgageAmount).toBeGreaterThan(base.mortgageAmount);
  });
  it('deposit cash increases', () => {
    expect(changed.depositCash).toBeGreaterThan(base.depositCash);
  });
  it('overbid cash increases', () => {
    expect(changed.overbidCash).toBeGreaterThan(base.overbidCash);
  });
  it('LBTT increases', () => {
    expect(changed.lbtt).toBeGreaterThanOrEqual(base.lbtt);
  });
  it('monthly payment increases', () => {
    expect(changed.payment).toBeGreaterThan(base.payment);
  });
});

describe('Slider Stability: Interest rate change', () => {
  const savings = 30000;
  const hr = 213029;
  const base = calcExplore(savings, hr, 8, 5, 4, 30, true);
  const changed = calcExplore(savings, hr, 8, 5, 6, 30, true);

  it('monthly payment increases', () => {
    expect(changed.payment).toBeGreaterThan(base.payment);
  });
  it('mortgage does NOT change', () => {
    expect(changed.mortgageAmount).toBe(base.mortgageAmount);
  });
  it('offer price does NOT change', () => {
    expect(changed.offerPrice).toBe(base.offerPrice);
  });
  it('deposit cash does NOT change', () => {
    expect(changed.depositCash).toBe(base.depositCash);
  });
  it('cash remaining does NOT change', () => {
    expect(changed.cashRemaining).toBe(base.cashRemaining);
  });
});

describe('Slider Stability: Term change', () => {
  const savings = 30000;
  const hr = 213029;
  const base = calcExplore(savings, hr, 8, 5, 4, 30, true);
  const changed = calcExplore(savings, hr, 8, 5, 4, 25, true);

  it('monthly payment increases with shorter term', () => {
    expect(changed.payment).toBeGreaterThan(base.payment);
  });
  it('mortgage does NOT change', () => {
    expect(changed.mortgageAmount).toBe(base.mortgageAmount);
  });
  it('cash remaining does NOT change', () => {
    expect(changed.cashRemaining).toBe(base.cashRemaining);
  });
});

// ===================================================================
// CORRECT EXAMPLE SCENARIO from prompt
// ===================================================================
describe('Example Scenario: £30k savings, £213k HR, 8% dep, 5% overbid', () => {
  const r = calcExplore(30000, 213029, 8, 5, 4, 30, true);

  it('offer price', () => {
    expect(r.offerPrice).toBe(213029 + Math.round(213029 * 0.05));
  });
  it('deposit cash', () => {
    expect(r.depositCash).toBe(Math.round(213029 * 0.08));
  });
  it('mortgage', () => {
    expect(r.mortgageAmount).toBe(213029 - r.depositCash);
  });
  it('LTV ~92%', () => {
    expect(Math.round(r.ltv)).toBe(92);
  });
  it('LBTT on offer price', () => {
    // FTB: 0% up to £175k, 2% £175k-£250k
    const expectedLbtt = Math.round((r.offerPrice - 175000) * 0.02);
    expect(r.lbtt).toBe(expectedLbtt);
  });
  it('total cash needed', () => {
    expect(r.totalCashNeeded).toBe(r.depositCash + r.overbidCash + r.lbtt + 3000);
  });
  it('cash remaining', () => {
    expect(r.cashRemaining).toBe(30000 - r.totalCashNeeded);
  });
  it('monthly payment ~£936', () => {
    expect(r.payment).toBeGreaterThan(900);
    expect(r.payment).toBeLessThan(960);
  });
});
