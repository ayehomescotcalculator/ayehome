/**
 * 100-scenario pre-launch stability gate.
 * Validates engine consistency + output completeness across FTB / mover / BTL,
 * 4 regions, 6 incomes, 6 savings tiers. Every 3rd scenario also perturbs
 * deposit / overbid / term and asserts monotonic, finite re-computation.
 */

import { describe, it, expect } from "vitest";
import { generateScenarios } from "./stress-scenarios";
import { runAffordability, runExplore } from "@/lib/affordability-engine";

const scenarios = generateScenarios();

interface Row {
  id: string;
  profile: string;
  archetype: string;
  status: "PASS" | "FAIL" | "PARTIAL";
  notes: string[];
}
const report: Row[] = [];

function finite(n: number): boolean {
  return Number.isFinite(n);
}

describe(`Stress harness — ${scenarios.length} scenarios`, () => {
  expect(scenarios.length).toBeGreaterThanOrEqual(100);

  for (const s of scenarios) {
    it(`${s.id} ${s.profile} [${s.archetype}]`, () => {
      const notes: string[] = [];
      let status: "PASS" | "FAIL" | "PARTIAL" = "PASS";

      const r = runAffordability(s.input);
      const f = r.final;
      const mo = r.maxOffer;

      // ── Completeness: every numeric field finite ──
      const numericFields: Array<[string, number]> = [
        ["HR", f.homeReportValue], ["offer", f.offerPrice], ["mortgage", f.mortgageAmount],
        ["deposit", f.depositCash], ["overbid", f.overbidCash], ["lbtt", f.lbtt],
        ["ads", f.ads], ["fees", f.fees], ["totalCash", f.totalCashNeeded],
        ["cashRemaining", f.cashRemaining], ["monthly", f.monthlyPayment],
        ["stress", f.stressPayment], ["ltv", f.ltv],
        ["mo.offer", mo.offerPrice], ["mo.mortgage", mo.mortgageAmount], ["mo.ltv", mo.ltv],
      ];
      for (const [name, v] of numericFields) {
        expect(finite(v), `${s.id} ${name} not finite (got ${v})`).toBe(true);
      }

      // ── Consistency ──
      if (f.homeReportValue > 0) {
        const expectedOffer = f.homeReportValue * (1 + s.input.overbidPct);
        expect(Math.abs(f.offerPrice - expectedOffer)).toBeLessThan(1);
        expect(f.mortgageAmount).toBeLessThanOrEqual(r.incomeMortgageMax + 1);
        expect(f.cashRemaining).toBeGreaterThanOrEqual(-1);
      }

      // maxOffer LTV + cash buffer
      expect(mo.ltv).toBeLessThanOrEqual(95.01);
      if (mo.homeReportValue > 0) {
        expect(mo.cashRemaining).toBeGreaterThanOrEqual(999);
      }

      // Binding ∈ enum
      expect(["income", "comfort", "cash"]).toContain(r.ceilings.binding);

      // Mover equity check
      if (s.input.buyerType !== "ftb") {
        const expectedEquity = Math.max(
          0,
          (s.input.estimatedSalePrice ?? 0) -
            (s.input.mortgageRemaining ?? 0) -
            (s.input.sellingCosts ?? 0),
        );
        expect(f.equity).toBe(expectedEquity);
      }

      // Impossible archetype: must produce a stable answer (HR may be 0)
      if (s.archetype === "impossible") {
        expect(f.homeReportValue).toBeGreaterThanOrEqual(0);
        // No NaN even when nothing affordable
      }

      // Soft warnings → PARTIAL
      if (mo.homeReportValue > 0 && mo.ltv > 90) {
        notes.push(`high LTV ${mo.ltv.toFixed(1)}%`);
        status = "PARTIAL";
      }
      if (f.cashRemaining >= 0 && f.cashRemaining < 2000 && f.homeReportValue > 0) {
        notes.push("low cash buffer");
        status = "PARTIAL";
      }

      // ── Scenario-mode perturbations every 3rd scenario ──
      const idxNum = parseInt(s.id.slice(1), 10);
      if (idxNum % 3 === 0 && f.homeReportValue > 1000) {
        const hr = f.homeReportValue;
        const baseParams = {
          homeReport: hr,
          depositPct: 5,
          overbidPct: s.input.overbidPct * 100,
          rate: s.input.interestRate,
          term: s.input.mortgageTermYears,
          savings: f.availableCash,
          buyerType: s.input.buyerType,
        };
        const base = runExplore(baseParams);
        const moreDeposit = runExplore({ ...baseParams, depositPct: 10 });
        const moreOverbid = runExplore({ ...baseParams, overbidPct: baseParams.overbidPct + 3 });
        const longerTerm = runExplore({ ...baseParams, term: 35 });

        for (const [name, e] of [["base", base], ["dep+10", moreDeposit], ["ob+3", moreOverbid], ["t35", longerTerm]] as const) {
          expect(finite(e.monthlyPayment), `${s.id} ${name} monthly`).toBe(true);
          expect(finite(e.mortgageAmount), `${s.id} ${name} mortgage`).toBe(true);
        }
        // Raising deposit to 10% → mortgage decreases vs 5%
        expect(moreDeposit.mortgageAmount).toBeLessThanOrEqual(base.mortgageAmount + 1);
      }


      report.push({ id: s.id, profile: s.profile, archetype: s.archetype, status, notes });
    });
  }

  it("prints PASS/FAIL report", () => {
    const pass = report.filter((r) => r.status === "PASS").length;
    const partial = report.filter((r) => r.status === "PARTIAL").length;
    const fail = report.filter((r) => r.status === "FAIL").length;
    const byBinding: Record<string, number> = {};
    for (const r of report) byBinding[r.archetype] = (byBinding[r.archetype] || 0) + 1;

    /* eslint-disable no-console */
    console.log("\n=== STRESS HARNESS REPORT ===");
    console.log(`Total: ${report.length}  PASS: ${pass}  PARTIAL: ${partial}  FAIL: ${fail}`);
    console.log("By archetype:", byBinding);
    const partials = report.filter((r) => r.status !== "PASS");
    if (partials.length) {
      console.log("\nNon-PASS rows:");
      for (const r of partials) console.log(`  ${r.id} ${r.status} ${r.profile} — ${r.notes.join("; ")}`);
    }
    console.log("=============================\n");
    /* eslint-enable no-console */

    expect(fail).toBe(0);
    expect(report.length).toBeGreaterThanOrEqual(100);
  });
});
