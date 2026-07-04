/**
 * LTV Single Source of Truth — Scottish Home Report compliance.
 *
 * Scottish lenders lend against the Home Report value, not the offer price.
 * These tests lock that behaviour in so regressions cannot reintroduce
 * `mortgage / offerPrice` anywhere on the LTV path.
 */
import { describe, it, expect } from "vitest";
import { calculateLTV } from "@/lib/mortgage";
import { runExplore, DEFAULT_RATE, DEFAULT_TERM } from "@/lib/affordability-engine";

describe("calculateLTV — pure utility", () => {
  it("HR £325,000, mortgage £266,500 → 82.0%", () => {
    expect(calculateLTV(266_500, 325_000)).toBeCloseTo(82.0, 1);
  });

  it("HR £181,820, mortgage £172,729 (5% deposit) → 95.0%", () => {
    expect(calculateLTV(172_729, 181_820)).toBeCloseTo(95.0, 1);
  });

  it("deposit sweep — HR £200,000", () => {
    expect(Math.round(calculateLTV(190_000, 200_000))).toBe(95);
    expect(Math.round(calculateLTV(180_000, 200_000))).toBe(90);
    expect(Math.round(calculateLTV(160_000, 200_000))).toBe(80);
  });

  it("mortgage > HR yields LTV > 100%", () => {
    expect(calculateLTV(220_000, 200_000)).toBeGreaterThan(100);
  });

  it("invalid HR returns 0", () => {
    expect(calculateLTV(100_000, 0)).toBe(0);
    expect(calculateLTV(100_000, -1)).toBe(0);
  });
});

describe("Engine LTV — runExplore", () => {
  const base = {
    homeReport: 325_000,
    depositPct: 18, // mortgage = 266,500
    rate: DEFAULT_RATE,
    term: DEFAULT_TERM,
    savings: 200_000,
    buyerType: "ftb" as const,
  };

  it("LTV is invariant to overbid (0/5/10/15%)", () => {
    const results = [0, 5, 10, 15].map((overbidPct) =>
      runExplore({ ...base, overbidPct })
    );
    // mortgage is unchanged
    const mortgages = results.map((r) => r.mortgageAmount);
    expect(new Set(mortgages).size).toBe(1);
    // ltv is unchanged
    const ltvs = results.map((r) => Math.round(r.ltv));
    expect(ltvs).toEqual([82, 82, 82, 82]);
    // offer price increases
    const offers = results.map((r) => r.offerPrice);
    expect(offers[1]).toBeGreaterThan(offers[0]);
    expect(offers[3]).toBeGreaterThan(offers[2]);
    // cashRemaining decreases as overbid rises
    expect(results[1].cashRemaining).toBeLessThan(results[0].cashRemaining);
    expect(results[3].cashRemaining).toBeLessThan(results[2].cashRemaining);
  });

  it("FTB 5% deposit at HR £181,820 → LTV 95%", () => {
    const r = runExplore({
      homeReport: 181_820,
      depositPct: 5,
      overbidPct: 5,
      rate: DEFAULT_RATE,
      term: DEFAULT_TERM,
      savings: 50_000,
      buyerType: "ftb",
    });
    expect(Math.round(r.ltv)).toBe(95);
  });

  it("deposit sweep reduces LTV monotonically", () => {
    const ltvs = [5, 10, 20].map(
      (depositPct) => runExplore({ ...base, depositPct, overbidPct: 0 }).ltv
    );
    expect(ltvs[0]).toBeGreaterThan(ltvs[1]);
    expect(ltvs[1]).toBeGreaterThan(ltvs[2]);
    expect(Math.round(ltvs[0])).toBe(95);
    expect(Math.round(ltvs[1])).toBe(90);
    expect(Math.round(ltvs[2])).toBe(80);
  });
});
