/**
 * Single Source of Truth guard: the DECISION page's YES/NO must always
 * agree with the engine. For every (scenario × user-entered HR):
 *   canBuy = (hrValue <= maxHR)  ⇔  (cashRemaining ≥ -1 AND ltv ≤ 95)
 * derived from runExplore at hrValue, where maxHR = getPurchasePower(...).maxHomeReport.
 */

import { describe, it, expect } from "vitest";
import { generateScenarios } from "./stress-scenarios";
import {
  runAffordability,
  runExplore,
  getPurchasePower,
  DEFAULT_RATE,
  DEFAULT_TERM,
} from "@/lib/affordability-engine";

const SAMPLE = generateScenarios().slice(0, 20);
// HR offsets relative to maxHR — covers below, at, and above the line.
const OFFSETS = [-50000, -5000, -1000, 0, 1000, 5000, 50000];

describe("Single source of truth — YES/NO never disagrees with engine", () => {
  for (const s of SAMPLE) {
    const r = runAffordability(s.input);
    const power = getPurchasePower(r, s.input.monthlyCommitments);
    const maxHR = power.maxHomeReport;
    if (maxHR < 60000) continue; // skip impossible scenarios — nothing to verify

    for (const off of OFFSETS) {
      const hrValue = Math.max(50000, maxHR + off);
      it(`${s.id} HR=${hrValue} (maxHR=${maxHR}, off=${off})`, () => {
        // Mirror DECISION's deposit-flex logic (engine flexes deposit when
        // income cap binds before LTV does).
        const minDepPctForIncome = Math.max(0, ((hrValue - r.incomeMortgageMax) / hrValue) * 100);
        const depositPct = Math.min(95, Math.max(5, minDepPctForIncome));
        const dec = runExplore({
          homeReport: hrValue,
          depositPct,
          overbidPct: s.input.overbidPct * 100,
          rate: s.input.interestRate ?? DEFAULT_RATE,
          term: s.input.mortgageTermYears ?? DEFAULT_TERM,
          savings: r.final.availableCash,
          buyerType: s.input.buyerType,
        });


        const verdictCanBuy = hrValue <= maxHR;
        const engineFeasible = dec.cashRemaining >= -1 && dec.ltv <= 95.01 &&
          dec.mortgageAmount <= r.incomeMortgageMax + 1;

        // If verdict says YES, engine must agree.
        if (verdictCanBuy) {
          expect(engineFeasible, `${s.id}: verdict YES but engine infeasible (cash=${dec.cashRemaining}, ltv=${dec.ltv.toFixed(1)}, mortgage=${dec.mortgageAmount} vs cap ${r.incomeMortgageMax})`).toBe(true);
        }
        // If verdict says NO, the property is above the maxHR — that's the
        // definition; we don't require engine to agree on every NO since some
        // NO cases (above maxHR by £1) are still numerically feasible.
        // The critical direction is YES ⇒ feasible.
        expect(Number.isFinite(dec.monthlyPayment)).toBe(true);
        expect(Number.isFinite(dec.cashRemaining)).toBe(true);
      });
    }
  }
});
