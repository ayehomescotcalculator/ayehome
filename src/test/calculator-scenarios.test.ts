import { describe, it, expect } from 'vitest';
import {
  calculateMonthlyTakeHome,
  calculateLBTT,
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
} from '@/lib/mortgage';

// Replicate calculator logic for testing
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
) {
  const adjustedIncome = totalIncome - totalCommitments * 12;

  const availableForMortgage = Math.max(0, monthlyTakeHome - totalCommitments);
  const monthlyBudget = Math.round(availableForMortgage * (comfortPct / 100));
  const maxMortgage_payment = calculatePrincipalFromPayment(monthlyBudget, STRESS_RATE, DEFAULT_TERM);

  // Iterative: deposit % depends on property, which depends on mortgage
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
  const depositPct = maxProperty > 0 ? (depositAmount / maxProperty) * 100 : 0;
  const multiple = getLenderMultiple(depositPct);
  const monthlyPayment = calculateMonthlyPayment(maxMortgage, DEFAULT_RATE, DEFAULT_TERM);
  const lbtt = calculateLBTT(maxProperty, isFirstTimeBuyer);
  const overbid = Math.round(maxProperty * 0.03);
  const cashAfter = depositAmount - overbid - lbtt - TOTAL_BUYING_FEES;
  const remaining = monthlyTakeHome - monthlyPayment - totalCommitments;

  return { maxMortgage, maxProperty, monthlyPayment, lbtt, overbid, cashAfter, remaining, multiple, depositPct };
}

// ===== FIRST-TIME BUYER SCENARIOS =====
describe('First-Time Buyer Scenarios', () => {

  // 1. Classic FTB — £32k + £36k, £20k deposit
  it('FTB #1: £32k+£36k, £20k deposit — realistic Scottish couple', () => {
    const income = 32000 + 36000;
    const deposit = 20000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #1:', { ...result, takeHome });
    expect(result.maxProperty).toBeGreaterThan(100000);
    expect(result.maxProperty).toBeLessThan(350000);
    expect(result.monthlyPayment).toBeLessThan(takeHome * 0.4);
    expect(result.remaining).toBeGreaterThan(0);
  });

  // 2. Single earner — £25k, £5k deposit — very tight
  it('FTB #2: Single £25k, £5k deposit — minimal entry', () => {
    const income = 25000;
    const deposit = 5000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #2:', { ...result, takeHome });
    expect(result.maxProperty).toBeGreaterThan(50000);
    expect(result.maxProperty).toBeLessThan(200000);
    // At 5% deposit → 4.0× multiple → £100k mortgage → ~£105k property
    expect(result.cashAfter).toBeLessThan(deposit); // fees eat into buffer
  });

  // 3. Can't afford yet — £18k, £2k saved
  it('FTB #3: £18k salary, £2k saved — not ready yet', () => {
    const income = 18000;
    const deposit = 2000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #3:', { ...result, takeHome });
    // Cash after should be negative — they can't cover fees + overbid
    expect(result.cashAfter).toBeLessThan(0);
    const saveMore = Math.abs(result.cashAfter);
    console.log(`  → Need to save £${saveMore} more`);
    expect(saveMore).toBeGreaterThan(0);
  });

  // 4. Debt-heavy FTB — £40k, £15k deposit, £600/mo commitments
  it('FTB #4: £40k, £15k deposit, £600/mo debt — commitments crush borrowing', () => {
    const income = 40000;
    const deposit = 15000;
    const commitments = 600;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, commitments, 27, true);
    const resultNoDebt = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #4 (with debt):', result);
    console.log('FTB #4 (no debt):', resultNoDebt);
    // Debt should significantly reduce buying power
    expect(result.maxProperty).toBeLessThan(resultNoDebt.maxProperty);
    expect(resultNoDebt.maxProperty - result.maxProperty).toBeGreaterThan(25000);
  });

  // 5. High earner FTB — £75k, £50k deposit
  it('FTB #5: £75k, £50k deposit — comfortable buyer', () => {
    const income = 75000;
    const deposit = 50000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #5:', { ...result, takeHome });
    expect(result.maxProperty).toBeGreaterThan(250000);
    expect(result.maxProperty).toBeLessThan(500000);
    expect(result.cashAfter).toBeGreaterThan(0);
  });

  // 6. Couple with childcare — £30k + £28k, £12k deposit, £400 childcare
  it('FTB #6: £30k+£28k, £12k deposit, £400/mo childcare', () => {
    const income = 30000 + 28000;
    const deposit = 12000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 400, 27, true);

    console.log('FTB #6:', { ...result, takeHome });
    expect(result.maxProperty).toBeGreaterThan(80000);
    expect(result.remaining).toBeGreaterThan(0);
  });

  // 7. Zero deposit — £35k — literally can't buy
  it('FTB #7: £35k, £0 deposit — cannot buy', () => {
    const income = 35000;
    const deposit = 0;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #7:', { ...result, takeHome });
    // With £0 deposit, cash after will be very negative
    expect(result.cashAfter).toBeLessThan(0);
    console.log(`  → Need to save £${Math.abs(result.cashAfter)} more`);
  });

  // 8. Minimum wage couple — £22k + £22k, £8k deposit
  it('FTB #8: £22k+£22k, £8k deposit — tight but possible', () => {
    const income = 22000 + 22000;
    const deposit = 8000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #8:', { ...result, takeHome });
    expect(result.maxProperty).toBeGreaterThan(60000);
  });

  // 9. High debt kills high earner — £55k, £25k deposit, £950/mo commitments
  it('FTB #9: £55k, £25k deposit, £950/mo debt — debt overwhelms income', () => {
    const income = 55000;
    const deposit = 25000;
    const commitments = 950;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, commitments, 27, true);

    console.log('FTB #9:', { ...result, takeHome });
    // Available for mortgage = takeHome - 950 → heavily reduced
    const availableMonthly = takeHome - commitments;
    console.log(`  → Available after commitments: £${Math.round(availableMonthly)}/mo`);
    // Adjusted income for multiple: 55000 - 950*12 = 43600
    expect(result.maxProperty).toBeLessThan(200000);
  });

  // 10. Big saver, low earner — £24k, £40k deposit (gift/inheritance)
  it('FTB #10: £24k salary, £40k deposit (gifted) — deposit-rich, income-poor', () => {
    const income = 24000;
    const deposit = 40000;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, deposit, takeHome, 0, 27, true);

    console.log('FTB #10:', { ...result, takeHome });
    // Income caps the mortgage even though deposit is large
    // 4.75× £24k = £114k mortgage, but payment-based might be lower
    expect(result.maxProperty).toBeGreaterThan(100000);
    expect(result.maxProperty).toBeLessThan(200000);
    expect(result.cashAfter).toBeGreaterThan(0); // big deposit = healthy buffer
  });
});

// ===== BUY/SELL (MOVER) SCENARIOS =====
describe('Buy/Sell (Mover) Scenarios', () => {

  // 11. Standard mover — selling £170k, £135k mortgage, £32k savings, £37k+£45k
  it('Mover #11: £37k+£45k, sell £170k, owe £135k, £32k savings', () => {
    const income = 37000 + 45000;
    const equity = Math.max(0, 170000 - 135000); // £35k
    const savings = 32000;
    const effectiveDeposit = equity + savings; // £67k
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #11:', { ...result, takeHome, equity, effectiveDeposit });
    expect(result.maxProperty).toBeGreaterThan(200000);
    expect(result.maxProperty).toBeLessThan(500000);
    expect(result.cashAfter).toBeGreaterThan(0);
  });

  // 12. Negative equity — selling £120k, owe £140k
  it('Mover #12: £30k+£30k, sell £120k, owe £140k — negative equity', () => {
    const income = 30000 + 30000;
    const equity = Math.max(0, 120000 - 140000); // £0
    const savings = 5000;
    const effectiveDeposit = equity + savings; // £5k only
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #12:', { ...result, takeHome, equity, effectiveDeposit });
    // With only £5k effective deposit, it's basically like a FTB with £5k
    expect(result.cashAfter).toBeLessThan(0);
    console.log(`  → Need to save £${Math.abs(result.cashAfter)} more`);
  });

  // 13. Mover with heavy debts — £45k+£50k, sell £250k, owe £180k, £800/mo commitments
  it('Mover #13: £45k+£50k, sell £250k, owe £180k, £800/mo debts', () => {
    const income = 45000 + 50000;
    const equity = 250000 - 180000; // £70k
    const savings = 10000;
    const effectiveDeposit = equity + savings; // £80k
    const commitments = 800;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, commitments, 27, false);
    const resultNoDebt = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #13 (with debt):', result);
    console.log('Mover #13 (no debt):', resultNoDebt);
    expect(result.maxProperty).toBeLessThan(resultNoDebt.maxProperty);
    expect(resultNoDebt.maxProperty - result.maxProperty).toBeGreaterThan(35000);
  });

  // 14. Downsizer — £40k, sell £350k, owe £50k, £0 savings
  it('Mover #14: £40k single, sell £350k, owe £50k — downsizing', () => {
    const income = 40000;
    const equity = 350000 - 50000; // £300k
    const effectiveDeposit = equity; // £300k
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #14:', { ...result, takeHome, equity });
    // Huge deposit, so income-based multiple caps the mortgage
    // 4.75× £40k = £190k mortgage → ~£490k property
    expect(result.maxProperty).toBeGreaterThan(350000);
    expect(result.cashAfter).toBeGreaterThan(0); // massive cash buffer
  });

  // 15. Young couple upgrading — £28k+£32k, sell £140k, owe £120k, £5k savings
  it('Mover #15: £28k+£32k, sell £140k, owe £120k, £5k savings — small equity', () => {
    const income = 28000 + 32000;
    const equity = 140000 - 120000; // £20k
    const savings = 5000;
    const effectiveDeposit = equity + savings; // £25k
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #15:', { ...result, takeHome, equity, effectiveDeposit });
    expect(result.maxProperty).toBeGreaterThan(150000);
    expect(result.maxProperty).toBeLessThan(350000);
  });

  // 16. Mover can't afford to move — £25k, sell £130k, owe £125k, £200/mo debt
  it('Mover #16: £25k, sell £130k, owe £125k, £200/mo debt — trapped', () => {
    const income = 25000;
    const equity = 130000 - 125000; // £5k
    const savings = 2000;
    const effectiveDeposit = equity + savings; // £7k
    const commitments = 200;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, commitments, 27, false);

    console.log('Mover #16:', { ...result, takeHome, equity });
    // With £7k deposit and low income, they can technically buy something very small
    // but the property they can afford (£83k) is very limiting
    expect(result.maxProperty).toBeLessThan(100000);
    console.log(`  → Can only afford ${result.maxProperty} — very constrained`);
  });

  // 17. High earner upgrading — £80k+£65k, sell £350k, owe £200k, £15k savings
  it('Mover #17: £80k+£65k, sell £350k, owe £200k — big upgrade', () => {
    const income = 80000 + 65000;
    const equity = 350000 - 200000; // £150k
    const savings = 15000;
    const effectiveDeposit = equity + savings; // £165k
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #17:', { ...result, takeHome });
    expect(result.maxProperty).toBeGreaterThan(450000);
    expect(result.cashAfter).toBeGreaterThan(0);
  });

  // 18. Mover with childcare + loans — £35k+£40k, sell £200k, owe £150k, £700/mo commitments
  it('Mover #18: £35k+£40k, sell £200k, owe £150k, £700/mo commitments', () => {
    const income = 35000 + 40000;
    const equity = 200000 - 150000; // £50k
    const savings = 8000;
    const effectiveDeposit = equity + savings; // £58k
    const commitments = 700;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, commitments, 27, false);

    console.log('Mover #18:', { ...result, takeHome });
    // Commitments reduce adjusted income: 75k - 8400 = 66.6k
    expect(result.remaining).toBeGreaterThan(0);
  });

  // 19. Single parent mover — £28k, sell £160k, owe £110k, £300 childcare
  it('Mover #19: £28k single, sell £160k, owe £110k, £300/mo childcare', () => {
    const income = 28000;
    const equity = 160000 - 110000; // £50k
    const savings = 3000;
    const effectiveDeposit = equity + savings; // £53k
    const commitments = 300;
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, commitments, 27, false);

    console.log('Mover #19:', { ...result, takeHome, equity });
    expect(result.maxProperty).toBeGreaterThan(100000);
  });

  // 20. Mover with £0 equity trying to move — £32k+£35k, sell £145k, owe £145k, £10k savings
  it('Mover #20: £32k+£35k, sell £145k, owe £145k, £10k savings — zero equity', () => {
    const income = 32000 + 35000;
    const equity = Math.max(0, 145000 - 145000); // £0
    const savings = 10000;
    const effectiveDeposit = equity + savings; // £10k
    const takeHome = calculateMonthlyTakeHome(income);
    const result = calcScenario(income, effectiveDeposit, takeHome, 0, 27, false);

    console.log('Mover #20:', { ...result, takeHome, equity, effectiveDeposit });
    // Basically like a FTB with £10k deposit
    expect(result.maxProperty).toBeGreaterThan(80000);
  });
});

// ===== CROSS-CUTTING CONCERNS =====
describe('Cross-cutting: "Save X more" messaging', () => {

  it('Users who cant afford should always get a positive save-more amount', () => {
    const cantAffordCases = [
      { income: 18000, deposit: 2000, commitments: 0, label: 'Very low income FTB' },
      { income: 35000, deposit: 0, commitments: 0, label: 'No deposit FTB' },
      { income: 25000, deposit: 3000, commitments: 500, label: 'Debt-laden low earner' },
      { income: 22000, deposit: 1000, commitments: 300, label: 'Minimum wage + debt' },
    ];

    for (const tc of cantAffordCases) {
      const takeHome = calculateMonthlyTakeHome(tc.income);
      const result = calcScenario(tc.income, tc.deposit, takeHome, tc.commitments, 27, true);
      console.log(`${tc.label}: cashAfter=${result.cashAfter}, saveMore=${Math.max(0, -result.cashAfter)}, property=${result.maxProperty}`);

      if (result.cashAfter < 0) {
        const saveMore = Math.abs(result.cashAfter);
        expect(saveMore).toBeGreaterThan(0);
        // The save-more amount should be reasonable (not millions)
        expect(saveMore).toBeLessThan(50000);
      }
    }
  });

  it('Income multiple is correctly capped by deposit percentage', () => {
    // Same income, different deposits should give different multiples
    const income = 50000;
    const takeHome = calculateMonthlyTakeHome(income);

    const with5pct = calcScenario(income, 5000, takeHome, 0, 27, true);   // ~5% dep → 4.0×
    const with15pct = calcScenario(income, 30000, takeHome, 0, 27, true);  // ~15% dep → 4.5×
    const with25pct = calcScenario(income, 50000, takeHome, 0, 27, true);  // ~20%+ dep → 4.75×

    console.log('Multiple progression:', {
      '5k dep': { multiple: with5pct.multiple, property: with5pct.maxProperty },
      '30k dep': { multiple: with15pct.multiple, property: with15pct.maxProperty },
      '50k dep': { multiple: with25pct.multiple, property: with25pct.maxProperty },
    });

    // More deposit should unlock more property (or at least not less)
    expect(with15pct.maxProperty).toBeGreaterThan(with5pct.maxProperty);
    expect(with25pct.maxProperty).toBeGreaterThan(with15pct.maxProperty);
  });

  it('Commitments strictly reduce borrowing power', () => {
    const income = 50000;
    const deposit = 20000;
    const takeHome = calculateMonthlyTakeHome(income);

    const noDebt = calcScenario(income, deposit, takeHome, 0, 27, true);
    const someDebt = calcScenario(income, deposit, takeHome, 300, 27, true);
    const heavyDebt = calcScenario(income, deposit, takeHome, 800, 27, true);

    console.log('Debt impact:', {
      noDebt: noDebt.maxProperty,
      '300/mo': someDebt.maxProperty,
      '800/mo': heavyDebt.maxProperty,
    });

    expect(someDebt.maxProperty).toBeLessThan(noDebt.maxProperty);
    expect(heavyDebt.maxProperty).toBeLessThan(someDebt.maxProperty);
  });
});
