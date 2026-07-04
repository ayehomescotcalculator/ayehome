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
const COMFORT_PCT = 27; // balanced

function getLenderMultiple(depositPct: number): number {
  if (depositPct >= 20) return 4.75;
  if (depositPct >= 15) return 4.5;
  if (depositPct >= 10) return 4.25;
  return 4.0;
}

type AffordabilityStatus = 'APPROVED' | 'STRETCHED' | 'REJECTED';
interface PersonaResult {
  label: string;
  takeHome: number;
  maxMortgage: number;
  maxProperty: number;
  deposit: number;
  ltv: number;
  monthlyPayment: number;
  lbtt: number;
  cashBuffer: number;
  housingRatio: number;
  totalBurdenRatio: number;
  status: AffordabilityStatus;
  rejectReasons: string[];
}

function assessPersona(p: {
  label: string;
  salary1: number;
  salary2?: number;
  deposit: number;
  commitments: number;
  ftb: boolean;
  equity?: number;
}): PersonaResult {
  const totalIncome = p.salary1 + (p.salary2 ?? 0);
  const effectiveDeposit = p.deposit + (p.equity ?? 0);
  const takeHome = calculateMonthlyTakeHome(totalIncome);
  const adjustedIncome = totalIncome - p.commitments * 12;
  const availableForMortgage = Math.max(0, takeHome - p.commitments);
  const monthlyBudget = Math.round(availableForMortgage * (COMFORT_PCT / 100));
  const maxMortgage_payment = calculatePrincipalFromPayment(monthlyBudget, STRESS_RATE, DEFAULT_TERM);

  // Iterative deposit-aware multiple
  let maxMortgage = maxMortgage_payment;
  for (let i = 0; i < 5; i++) {
    const estProperty = maxMortgage + effectiveDeposit;
    const depPct = estProperty > 0 ? (effectiveDeposit / estProperty) * 100 : 5;
    const multiple = getLenderMultiple(depPct);
    const incomeMax = Math.max(0, adjustedIncome * multiple);
    const newMax = Math.min(incomeMax, maxMortgage_payment);
    if (newMax === maxMortgage) break;
    maxMortgage = newMax;
  }

  const maxProperty = maxMortgage + effectiveDeposit;
  const monthlyPayment = calculateMonthlyPayment(maxMortgage, DEFAULT_RATE, DEFAULT_TERM);
  const lbtt = calculateLBTT(maxProperty, p.ftb);
  const overbid = Math.round(maxProperty * 0.03);
  const ltv = maxProperty > 0 ? (maxMortgage / maxProperty) * 100 : 0;
  const cashBuffer = effectiveDeposit - overbid - lbtt - TOTAL_BUYING_FEES;
  const housingRatio = takeHome > 0 ? (monthlyPayment / takeHome) * 100 : 0;
  const totalBurdenRatio = takeHome > 0 ? ((monthlyPayment + p.commitments) / takeHome) * 100 : 0;

  const rejectReasons: string[] = [];
  if (totalBurdenRatio > 45) rejectReasons.push(`Housing+commitments = ${totalBurdenRatio.toFixed(0)}% > 45% of take-home`);
  if (ltv > 95) rejectReasons.push(`LTV ${ltv.toFixed(0)}% exceeds 95%`);
  if (cashBuffer < 3000) rejectReasons.push(`Cash buffer £${cashBuffer} < £3,000 safety net`);
  if (effectiveDeposit <= 0) rejectReasons.push('No deposit available');

  let status: AffordabilityStatus = 'APPROVED';
  if (rejectReasons.length > 0) {
    status = rejectReasons.some(r => r.includes('exceeds') || r.includes('No deposit') || r.includes('< £3,000') && cashBuffer < 0) ? 'REJECTED' : 'STRETCHED';
    // Hard reject if multiple critical issues
    if (rejectReasons.length >= 2) status = 'REJECTED';
  }

  return {
    label: p.label,
    takeHome,
    maxMortgage,
    maxProperty,
    deposit: effectiveDeposit,
    ltv,
    monthlyPayment,
    lbtt,
    cashBuffer,
    housingRatio,
    totalBurdenRatio,
    status,
    rejectReasons,
  };
}

// =====================================================
// 25 REALISTIC SCOTTISH BUYER PERSONAS
// =====================================================
describe('Scottish Buyer Personas (25 profiles)', () => {
  const personas = [
    // --- APPROVED ---
    { label: '1. Young professional Edinburgh — £35k, £15k saved', salary1: 35000, deposit: 15000, commitments: 0, ftb: true },
    { label: '2. Couple FTB Glasgow — £32k+£28k, £20k saved', salary1: 32000, salary2: 28000, deposit: 20000, commitments: 0, ftb: true },
    { label: '3. Couple FTB — £37k+£45k, £25k saved', salary1: 37000, salary2: 45000, deposit: 25000, commitments: 0, ftb: true },
    { label: '4. High earner FTB — £75k, £60k saved', salary1: 75000, deposit: 60000, commitments: 0, ftb: true },
    { label: '5. Low income debt-free — £22k, £12k saved', salary1: 22000, deposit: 12000, commitments: 0, ftb: true },
    { label: '6. Mover with equity — £40k+£35k, sell £250k owe £150k, £10k savings', salary1: 40000, salary2: 35000, deposit: 10000, commitments: 0, ftb: false, equity: 100000 },
    { label: '7. Downsizer — £40k, sell £350k owe £50k', salary1: 40000, deposit: 0, commitments: 0, ftb: false, equity: 300000 },
    { label: '8. Couple with small commitments — £38k+£32k, £18k, £150/mo', salary1: 38000, salary2: 32000, deposit: 18000, commitments: 150, ftb: true },

    // --- STRETCHED ---
    { label: '9. Single with car finance — £30k, £10k, £250/mo', salary1: 30000, deposit: 10000, commitments: 250, ftb: true },
    { label: '10. Couple with childcare — £28k+£26k, £8k, £500/mo', salary1: 28000, salary2: 26000, deposit: 8000, commitments: 500, ftb: true },
    { label: '11. Young upgrader small equity — £28k+£30k, sell £140k owe £120k, £3k', salary1: 28000, salary2: 30000, deposit: 3000, commitments: 0, ftb: false, equity: 20000 },
    { label: '12. Single parent — £24k, £8k, £200/mo', salary1: 24000, deposit: 8000, commitments: 200, ftb: true },
    { label: '13. Moderate earner with loans — £42k, £20k, £350/mo', salary1: 42000, deposit: 20000, commitments: 350, ftb: true },

    // --- REJECTED ---
    { label: '14. Over-leveraged — £35k, £5k, £800/mo debts', salary1: 35000, deposit: 5000, commitments: 800, ftb: true },
    { label: '15. No deposit — £40k, £0 saved', salary1: 40000, deposit: 0, commitments: 0, ftb: true },
    { label: '16. Very low income — £18k, £2k saved', salary1: 18000, deposit: 2000, commitments: 0, ftb: true },
    { label: '17. Massive debt burden — £55k, £10k, £1200/mo', salary1: 55000, deposit: 10000, commitments: 1200, ftb: true },
    { label: '18. Negative equity mover — £30k+£30k, sell £120k owe £140k, £3k', salary1: 30000, salary2: 30000, deposit: 3000, commitments: 0, ftb: false, equity: 0 },
    { label: '19. Tiny deposit — £28k, £3k saved', salary1: 28000, deposit: 3000, commitments: 0, ftb: true },
    { label: '20. Debt + low deposit — £32k, £4k, £600/mo', salary1: 32000, deposit: 4000, commitments: 600, ftb: true },

    // --- EDGE CASES ---
    { label: '21. High earner high debt — £100k, £30k, £950/mo', salary1: 100000, deposit: 30000, commitments: 950, ftb: true },
    { label: '22. Couple £100k+ — £65k+£55k, £80k, £200/mo', salary1: 65000, salary2: 55000, deposit: 80000, commitments: 200, ftb: false, equity: 0 },
    { label: '23. Minimum wage couple — £21k+£21k, £6k, £100/mo', salary1: 21000, salary2: 21000, deposit: 6000, commitments: 100, ftb: true },
    { label: '24. Single £50k FTB — £50k, £35k saved', salary1: 50000, deposit: 35000, commitments: 0, ftb: true },
    { label: '25. Mover with heavy debts — £45k+£50k, sell £250k owe £180k, £5k, £900/mo', salary1: 45000, salary2: 50000, deposit: 5000, commitments: 900, ftb: false, equity: 70000 },
  ];

  const results: PersonaResult[] = [];

  for (const p of personas) {
    it(`${p.label}`, () => {
      const r = assessPersona(p);
      results.push(r);

      console.log([
        `\n${r.label}`,
        `  Status: ${r.status}`,
        `  Take-home: £${r.takeHome}/mo`,
        `  Max property: £${r.maxProperty}`,
        `  Deposit: £${r.deposit} (${r.maxProperty > 0 ? ((r.deposit / r.maxProperty) * 100).toFixed(0) : 0}%)`,
        `  LTV: ${r.ltv.toFixed(0)}%`,
        `  Payment: £${r.monthlyPayment.toFixed(0)}/mo`,
        `  Housing ratio: ${r.housingRatio.toFixed(0)}%`,
        `  Total burden: ${r.totalBurdenRatio.toFixed(0)}%`,
        `  LBTT: £${r.lbtt}`,
        `  Cash buffer: £${r.cashBuffer}`,
        r.rejectReasons.length > 0 ? `  ⚠ ${r.rejectReasons.join('; ')}` : '  ✓ All clear',
      ].join('\n'));

      // Basic sanity checks for all personas
      expect(r.takeHome).toBeGreaterThan(0);
      expect(r.maxProperty).toBeGreaterThanOrEqual(0);
      expect(r.monthlyPayment).toBeGreaterThanOrEqual(0);

      // Verify status matches expectations
      if (r.status === 'APPROVED') {
        expect(r.totalBurdenRatio).toBeLessThanOrEqual(45);
        expect(r.ltv).toBeLessThanOrEqual(95);
      }
    });
  }

  it('Summary: distribution of statuses is realistic', () => {
    // Run all personas
    const allResults = personas.map(p => assessPersona(p));
    const approved = allResults.filter(r => r.status === 'APPROVED').length;
    const stretched = allResults.filter(r => r.status === 'STRETCHED').length;
    const rejected = allResults.filter(r => r.status === 'REJECTED').length;

    console.log(`\n=== PERSONA SUMMARY ===`);
    console.log(`APPROVED: ${approved}`);
    console.log(`STRETCHED: ${stretched}`);
    console.log(`REJECTED: ${rejected}`);
    console.log(`Total: ${allResults.length}`);

    // At least some of each category
    expect(approved).toBeGreaterThan(3);
    expect(rejected).toBeGreaterThan(3);
    // Total should be 25
    expect(allResults.length).toBe(25);
  });
});
