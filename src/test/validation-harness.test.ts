import { describe, it, expect } from 'vitest';
import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
} from '@/lib/mortgage';

// =====================================================
// 1. SCOTTISH INCOME TAX TAKE-HOME ACCURACY
// =====================================================
describe('Scottish Income Tax Take-Home', () => {
  // Reference values calculated manually using Scottish 2024/25 bands:
  // Starter 19% (£12,571–£14,732), Basic 20% (£14,733–£25,688),
  // Intermediate 21% (£25,689–£43,662), Higher 42% (£43,663–£75,000),
  // Advanced 45% (£75,001–£125,140), Top 48% (£125,141+)
  // NI: 8% on £12,570–£50,270, 2% above

  const cases = [
    { gross: 20000, expectedMonthly: 1495, label: '£20k — starter/basic' },
    { gross: 25000, expectedMonthly: 1795, label: '£25k — basic band' },
    { gross: 30000, expectedMonthly: 2092, label: '£30k — intermediate' },
    { gross: 35000, expectedMonthly: 2387, label: '£35k — intermediate' },
    { gross: 40000, expectedMonthly: 2683, label: '£40k — intermediate/higher boundary' },
    { gross: 50000, expectedMonthly: 3164, label: '£50k — higher band' },
    { gross: 60000, expectedMonthly: 3629, label: '£60k — higher band' },
    { gross: 75000, expectedMonthly: 4329, label: '£75k — top of higher' },
    { gross: 100000, expectedMonthly: 5433, label: '£100k — advanced band' },
    { gross: 150000, expectedMonthly: 7077, label: '£150k — top band, no PA' },
  ];

  for (const tc of cases) {
    it(`${tc.label}: gross £${tc.gross} → ~£${tc.expectedMonthly}/mo`, () => {
      const actual = calculateMonthlyTakeHome(tc.gross);
      const tolerance = tc.expectedMonthly * 0.02; // ±2% tolerance (our bands are simplified)
      console.log(`Tax test £${tc.gross}: expected £${tc.expectedMonthly}, got £${actual}, diff £${Math.abs(actual - tc.expectedMonthly)}`);
      expect(actual).toBeGreaterThan(tc.expectedMonthly - tolerance);
      expect(actual).toBeLessThan(tc.expectedMonthly + tolerance);
    });
  }
});

// =====================================================
// 2. LBTT PROPERTY TAX CALCULATION
// =====================================================
describe('LBTT Calculation', () => {
  // Non-FTB bands: 0% to £145k, 2% £145-250k, 5% £250-325k, 10% £325-750k, 12% £750k+
  // FTB: 0% to £175k, then 2% £175-250k, 5% £250-325k, 10% £325-750k, 12% £750k+

  const nonFtbCases = [
    { price: 130000, expected: 0, label: '£130k — below threshold' },
    { price: 145000, expected: 0, label: '£145k — at threshold' },
    { price: 170000, expected: 500, label: '£170k — (170-145)*2% = £500' },
    { price: 200000, expected: 1100, label: '£200k — (200-145)*2% = £1,100' },
    { price: 250000, expected: 2100, label: '£250k — full 2% band' },
    { price: 275000, expected: 3350, label: '£275k — 2100 + (275-250)*5% = £3,350' },
    { price: 325000, expected: 5850, label: '£325k — 2100 + 3750 = £5,850' },
    { price: 400000, expected: 13350, label: '£400k — 5850 + (400-325)*10% = £13,350' },
    { price: 500000, expected: 23350, label: '£500k' },
    { price: 750000, expected: 48350, label: '£750k' },
    { price: 1000000, expected: 78350, label: '£1m — 48350 + (1m-750k)*12%' },
  ];

  for (const tc of nonFtbCases) {
    it(`Non-FTB ${tc.label}: LBTT = £${tc.expected}`, () => {
      const actual = calculateLBTT(tc.price, false);
      console.log(`LBTT non-FTB £${tc.price}: expected £${tc.expected}, got £${actual}`);
      expect(actual).toBe(tc.expected);
    });
  }

  const ftbCases = [
    { price: 130000, expected: 0, label: '£130k — FTB relief' },
    { price: 175000, expected: 0, label: '£175k — FTB threshold' },
    { price: 200000, expected: 500, label: '£200k — (200-175)*2% = £500' },
    { price: 250000, expected: 1500, label: '£250k — (250-175)*2% = £1,500' },
    { price: 275000, expected: 2750, label: '£275k — 1500 + (275-250)*5%' },
    { price: 325000, expected: 5250, label: '£325k — FTB' },
    { price: 400000, expected: 12750, label: '£400k — FTB' },
  ];

  for (const tc of ftbCases) {
    it(`FTB ${tc.label}: LBTT = £${tc.expected}`, () => {
      const actual = calculateLBTT(tc.price, true);
      console.log(`LBTT FTB £${tc.price}: expected £${tc.expected}, got £${actual}`);
      expect(actual).toBe(tc.expected);
    });
  }
});

// =====================================================
// 3. MORTGAGE PAYMENT ENGINE
// =====================================================
describe('Mortgage Payment Accuracy', () => {
  // Standard amortisation: M = P * [r(1+r)^n] / [(1+r)^n - 1]
  // Reference: £100k @ 5.5% / 25yr = £614.09/mo

  const cases = [
    { principal: 100000, rate: 5.5, term: 25, expected: 614, label: '£100k @ 5.5% / 25yr' },
    { principal: 150000, rate: 5.5, term: 25, expected: 921, label: '£150k @ 5.5% / 25yr' },
    { principal: 200000, rate: 5.5, term: 25, expected: 1228, label: '£200k @ 5.5% / 25yr' },
    { principal: 100000, rate: 4.0, term: 30, expected: 477, label: '£100k @ 4.0% / 30yr' },
    { principal: 150000, rate: 4.0, term: 30, expected: 716, label: '£150k @ 4.0% / 30yr' },
    { principal: 200000, rate: 4.0, term: 30, expected: 955, label: '£200k @ 4.0% / 30yr' },
    { principal: 250000, rate: 4.0, term: 25, expected: 1319, label: '£250k @ 4.0% / 25yr' },
    { principal: 300000, rate: 3.5, term: 30, expected: 1347, label: '£300k @ 3.5% / 30yr' },
    { principal: 100000, rate: 0, term: 25, expected: 333, label: '£100k @ 0% / 25yr (interest-free)' },
  ];

  for (const tc of cases) {
    it(`${tc.label} → ~£${tc.expected}/mo`, () => {
      const actual = calculateMonthlyPayment(tc.principal, tc.rate, tc.term);
      const tolerance = tc.expected * 0.02; // ±2%
      console.log(`Payment £${tc.principal} @ ${tc.rate}%: expected £${tc.expected}, got £${actual.toFixed(2)}`);
      expect(actual).toBeGreaterThan(tc.expected - tolerance);
      expect(actual).toBeLessThan(tc.expected + tolerance);
    });
  }

  it('Reverse: calculatePrincipalFromPayment inverts correctly', () => {
    const principal = 200000;
    const rate = 4.0;
    const term = 30;
    const payment = calculateMonthlyPayment(principal, rate, term);
    const reversed = calculatePrincipalFromPayment(payment, rate, term);
    console.log(`Reverse test: original £${principal}, payment £${payment.toFixed(2)}, reversed £${reversed}`);
    expect(Math.abs(reversed - principal)).toBeLessThan(100); // within £100
  });
});

// =====================================================
// 4. OVERBID TESTING (Scottish offers-over)
// =====================================================
describe('Scottish Overbid System', () => {
  const homeReportValue = 200000;

  const overbidCases = [
    { pct: 0, expectedExtra: 0 },
    { pct: 3, expectedExtra: 6000 },
    { pct: 5, expectedExtra: 10000 },
    { pct: 10, expectedExtra: 20000 },
  ];

  for (const tc of overbidCases) {
    it(`+${tc.pct}% overbid on £${homeReportValue} = £${tc.expectedExtra} extra cash`, () => {
      const extra = Math.round(homeReportValue * (tc.pct / 100));
      expect(extra).toBe(tc.expectedExtra);
      // Overbid must come from cash, not mortgage
      // mortgage is based on home report value, overbid is cash on top
    });
  }
});

// =====================================================
// 5. CASH BUFFER VALIDATION
// =====================================================
describe('Cash Buffer After Purchase', () => {
  const TOTAL_BUYING_FEES = 3000;

  it('£20k deposit, £150k property, FTB — buffer should be healthy', () => {
    const deposit = 20000;
    const property = 150000;
    const overbid = Math.round(property * 0.03); // 4500
    const lbtt = calculateLBTT(property, true); // 0 (under £175k)
    const buffer = deposit - overbid - lbtt - TOTAL_BUYING_FEES;
    console.log(`Buffer: £${deposit} - £${overbid} overbid - £${lbtt} LBTT - £${TOTAL_BUYING_FEES} fees = £${buffer}`);
    expect(buffer).toBe(12500);
    expect(buffer).toBeGreaterThan(3000);
  });

  it('£5k deposit, £90k property — buffer is dangerously low', () => {
    const deposit = 5000;
    const property = 90000;
    const overbid = Math.round(property * 0.03);
    const lbtt = calculateLBTT(property, true);
    const buffer = deposit - overbid - lbtt - TOTAL_BUYING_FEES;
    console.log(`Buffer: £${deposit} - £${overbid} - £${lbtt} - £${TOTAL_BUYING_FEES} = £${buffer}`);
    expect(buffer).toBeLessThan(3000); // should flag as insufficient
  });

  it('£2k deposit, £70k property — buffer is negative (REJECT)', () => {
    const deposit = 2000;
    const property = 70000;
    const overbid = Math.round(property * 0.03);
    const lbtt = calculateLBTT(property, true);
    const buffer = deposit - overbid - lbtt - TOTAL_BUYING_FEES;
    console.log(`Buffer: £${deposit} - £${overbid} - £${lbtt} - £${TOTAL_BUYING_FEES} = £${buffer}`);
    expect(buffer).toBeLessThan(0);
  });
});

// =====================================================
// 6. DEPOSIT / LTV SCENARIOS (FTB)
// =====================================================
describe('FTB Deposit / LTV Scenarios', () => {
  const homePrice = 200000;

  const cases = [
    { depositPct: 5, deposit: 10000, mortgage: 190000, ltv: 95 },
    { depositPct: 10, deposit: 20000, mortgage: 180000, ltv: 90 },
    { depositPct: 15, deposit: 30000, mortgage: 170000, ltv: 85 },
    { depositPct: 20, deposit: 40000, mortgage: 160000, ltv: 80 },
  ];

  for (const tc of cases) {
    it(`${tc.depositPct}% deposit on £${homePrice} → LTV ${tc.ltv}%`, () => {
      const deposit = homePrice * (tc.depositPct / 100);
      const mortgage = homePrice - deposit;
      const ltv = ((mortgage / homePrice) * 100);
      expect(deposit).toBe(tc.deposit);
      expect(mortgage).toBe(tc.mortgage);
      expect(ltv).toBe(tc.ltv);

      // Verify payment
      const payment = calculateMonthlyPayment(mortgage, 4.0, 30);
      console.log(`${tc.depositPct}% dep: mortgage £${mortgage}, LTV ${ltv}%, payment £${payment.toFixed(2)}/mo`);
      expect(payment).toBeGreaterThan(0);
    });
  }

  it('LTV > 95% should be flagged', () => {
    const deposit = 8000;
    const homePrice2 = 200000;
    const ltv = ((homePrice2 - deposit) / homePrice2) * 100;
    expect(ltv).toBeGreaterThan(95);
    // This should trigger a rejection
  });
});
