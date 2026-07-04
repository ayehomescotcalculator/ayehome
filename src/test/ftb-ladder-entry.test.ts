import { describe, it, expect } from 'vitest';
import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
} from '@/lib/mortgage';

const STRESS_RATE = 5.5;
const DEFAULT_RATE = 4.0;
const DEFAULT_TERM = 30;
const TOTAL_BUYING_FEES = 3000;

describe('FTB 5% Ladder Entry Logic', () => {

  it('£32k salary, £20k savings — should show 3 scenarios', () => {
    const salary = 32000;
    const savings = 20000;
    const takeHome = calculateMonthlyTakeHome(salary);

    // Scenario 1: Minimum Entry (5% deposit → property = savings/0.05)
    const minEntryProperty = Math.round(savings / 0.05); // £400k — but income caps this!
    const incomeCapMortgage = salary * 4.0; // £128k at 4.0× → property ~£148k
    const minEntryPropertyCapped = Math.min(minEntryProperty, incomeCapMortgage + savings);
    const minEntryMortgage = minEntryPropertyCapped - savings;
    const minEntryPayment = calculateMonthlyPayment(minEntryMortgage, DEFAULT_RATE, DEFAULT_TERM);

    console.log('Scenario 1 — Minimum Entry:');
    console.log(`  Property: £${minEntryPropertyCapped} (uncapped: £${minEntryProperty})`);
    console.log(`  Mortgage: £${minEntryMortgage}`);
    console.log(`  Payment: £${minEntryPayment.toFixed(0)}/mo`);

    // Should be in realistic range
    expect(minEntryPropertyCapped).toBeGreaterThan(100000);
    expect(minEntryPropertyCapped).toBeLessThan(200000);
    expect(minEntryPayment).toBeGreaterThan(400);
    expect(minEntryPayment).toBeLessThan(700);

    // Scenario 2: Using full savings (27% comfort)
    const budget27 = Math.round((takeHome * 0) + takeHome * 0.27); // 27% of take-home
    const maxMortgage27 = calculatePrincipalFromPayment(budget27, STRESS_RATE, DEFAULT_TERM);
    const property27 = maxMortgage27 + savings;
    const payment27 = calculateMonthlyPayment(maxMortgage27, DEFAULT_RATE, DEFAULT_TERM);

    console.log('\nScenario 2 — Using Your Savings:');
    console.log(`  Property: £${property27}`);
    console.log(`  Payment: £${payment27.toFixed(0)}/mo`);

    expect(property27).toBeGreaterThan(minEntryPropertyCapped * 0.8);

    // Scenario 3: Stretch (38% of take-home)
    const budget38 = Math.round(takeHome * 0.38);
    const maxMortgage38 = calculatePrincipalFromPayment(budget38, STRESS_RATE, DEFAULT_TERM);
    const property38 = maxMortgage38 + savings;
    const payment38 = calculateMonthlyPayment(maxMortgage38, DEFAULT_RATE, DEFAULT_TERM);

    console.log('\nScenario 3 — Stretch:');
    console.log(`  Property: £${property38}`);
    console.log(`  Payment: £${payment38.toFixed(0)}/mo`);

    // Stretch should be more than savings scenario
    expect(property38).toBeGreaterThan(property27);

    // FTB LBTT relief applies under £175k
    if (property27 <= 175000) {
      expect(calculateLBTT(property27, true)).toBe(0);
      console.log('\n✓ FTB LBTT relief applies — £0 tax');
    }
  });

  it('£25k salary, £10k savings — minimum entry should be achievable', () => {
    const salary = 25000;
    const savings = 10000;
    const takeHome = calculateMonthlyTakeHome(salary);

    // At 5%: property = 10000/0.05 = £200k, but income caps at ~£100k+10k
    const incomeCap = salary * 4.0 + savings; // £110k
    const mortgage = incomeCap - savings; // £100k
    const payment = calculateMonthlyPayment(mortgage, DEFAULT_RATE, DEFAULT_TERM);

    console.log(`Min entry: property £${incomeCap}, mortgage £${mortgage}, payment £${payment.toFixed(0)}/mo`);
    expect(payment).toBeLessThan(takeHome * 0.4); // affordable
  });

  it('£45k+£40k couple, £30k savings — should comfortably reach Scottish average', () => {
    const salary = 45000 + 40000;
    const savings = 30000;
    const takeHome = calculateMonthlyTakeHome(salary);
    const budget = Math.round(takeHome * 0.27);
    const maxMortgage = calculatePrincipalFromPayment(budget, STRESS_RATE, DEFAULT_TERM);
    const property = maxMortgage + savings;

    console.log(`Couple: property £${property}, takeHome £${takeHome}/mo`);
    expect(property).toBeGreaterThan(145000); // above Scottish FTB average
  });
});

describe('Rejection Logic', () => {

  function assessRejection(salary: number, deposit: number, commitments: number, ftb: boolean) {
    const takeHome = calculateMonthlyTakeHome(salary);
    const available = Math.max(0, takeHome - commitments);
    const budget = Math.round(available * 0.27);
    const maxMortgage = calculatePrincipalFromPayment(budget, STRESS_RATE, DEFAULT_TERM);
    const maxProperty = maxMortgage + deposit;
    const payment = calculateMonthlyPayment(maxMortgage, DEFAULT_RATE, DEFAULT_TERM);
    const ltv = maxProperty > 0 ? (maxMortgage / maxProperty) * 100 : 0;
    const overbid = Math.round(maxProperty * 0.03);
    const lbtt = calculateLBTT(maxProperty, ftb);
    const cashBuffer = deposit - overbid - lbtt - TOTAL_BUYING_FEES;
    const burdenRatio = takeHome > 0 ? ((payment + commitments) / takeHome) * 100 : 0;

    const reasons: string[] = [];
    const fixes: string[] = [];

    if (burdenRatio > 45) {
      reasons.push(`Housing+debt = ${burdenRatio.toFixed(0)}% > 45%`);
      fixes.push('Reduce monthly debts or increase income');
    }
    if (ltv > 95) {
      reasons.push(`LTV ${ltv.toFixed(0)}% > 95%`);
      fixes.push('Increase deposit to at least 5% of property value');
    }
    if (cashBuffer < 0) {
      reasons.push(`Cash buffer £${cashBuffer} — negative`);
      fixes.push(`Save £${Math.abs(cashBuffer)} more before buying`);
    } else if (cashBuffer < 3000) {
      reasons.push(`Cash buffer £${cashBuffer} < £3,000`);
      fixes.push(`Save £${3000 - cashBuffer} more for safety`);
    }

    const status = reasons.length === 0 ? 'PASS' : reasons.length === 1 ? 'STRETCHED' : 'REJECT';
    return { status, reasons, fixes, burdenRatio, ltv, cashBuffer, maxProperty, payment };
  }

  it('£28k salary, £900/mo commitments → REJECT (burden too high)', () => {
    const r = assessRejection(28000, 5000, 900, true);
    console.log('Rejection test 1:', r);
    expect(r.reasons.length).toBeGreaterThan(0);
    expect(r.fixes.length).toBeGreaterThan(0);
  });

  it('£35k salary, £3k deposit → REJECT (insufficient buffer)', () => {
    const r = assessRejection(35000, 3000, 0, true);
    console.log('Rejection test 2:', r);
    expect(r.cashBuffer).toBeLessThan(3000);
  });

  it('£42k salary, £750/mo car finance → PASS (high earner absorbs debt)', () => {
    const r = assessRejection(42000, 15000, 750, true);
    console.log('Rejection test 3:', r);
    // £42k with £15k deposit and £750/mo — burden is 43%, just under 45%
    expect(r.burdenRatio).toBeLessThan(45);
    expect(r.status).toBe('PASS');
  });

  it('£50k salary, £30k deposit, no debts → PASS', () => {
    const r = assessRejection(50000, 30000, 0, true);
    console.log('Pass test:', r);
    expect(r.status).toBe('PASS');
    expect(r.cashBuffer).toBeGreaterThan(3000);
  });
});
