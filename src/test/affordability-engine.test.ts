import { describe, it, expect } from "vitest";
import {
  runAffordability,
  runExplore,
  getIncomeMultiple,
  classifyLifestyle,
} from "@/lib/affordability-engine";

describe("classifyLifestyle", () => {
  const tk = 4000;
  it("returns comfortable below 35%", () => {
    expect(classifyLifestyle({ monthlyPayment: 1000, monthlyCommitments: 300, monthlyTakeHome: tk })).toBe("comfortable");
  });
  it("returns tight at 35%", () => {
    expect(classifyLifestyle({ monthlyPayment: 1400, monthlyCommitments: 0, monthlyTakeHome: tk })).toBe("tight");
  });
  it("returns tight just below 45%", () => {
    expect(classifyLifestyle({ monthlyPayment: 1700, monthlyCommitments: 0, monthlyTakeHome: tk })).toBe("tight");
  });
  it("returns stretched at 45%+", () => {
    expect(classifyLifestyle({ monthlyPayment: 1800, monthlyCommitments: 0, monthlyTakeHome: tk })).toBe("stretched");
  });
  it("returns stretched when take-home is zero", () => {
    expect(classifyLifestyle({ monthlyPayment: 0, monthlyCommitments: 0, monthlyTakeHome: 0 })).toBe("stretched");
  });
});

describe("Affordability Engine — core", () => {
  it("income multiple: 4.5 single, 4.0 joint", () => {
    expect(getIncomeMultiple(1)).toBe(4.5);
    expect(getIncomeMultiple(2)).toBe(4.0);
  });

  it("Scottish model: overbid IS cash, mortgage capped at HR", () => {
    const r = runAffordability({
      applicants: 1,
      income1: 68000,
      income2: 0,
      savings: 20000,
      monthlyCommitments: 0,
      comfortPct: 0.28,
      overbidPct: 0.05,
      interestRate: 4.5,
      mortgageTermYears: 30,
      buyerType: "ftb",
      depositPct: 0.05,
    });

    expect(r.ceilings.binding).toBe("cash");
    // HR should be around 181k (20k savings, deposit+overbid+fees)
    expect(r.final.homeReportValue).toBeGreaterThan(150000);
    expect(r.final.homeReportValue).toBeLessThan(200000);
    // Mortgage = HR * (1 - depositPct), capped at HR
    expect(r.final.mortgageAmount).toBeCloseTo(r.final.homeReportValue * 0.95, 0);
    // Overbid is 100% cash
    expect(r.final.overbidCash).toBeCloseTo(r.final.homeReportValue * 0.05, 0);
    // Offer = HR + overbid
    expect(r.final.offerPrice).toBeCloseTo(r.final.homeReportValue * 1.05, 0);
    // Cash = deposit + overbid + LBTT + fees
    expect(r.final.totalCashNeeded).toBeCloseTo(
      r.final.depositCash + r.final.overbidCash + r.final.lbtt + r.final.fees, 0
    );
    expect(r.final.cashRemaining).toBeGreaterThanOrEqual(-1);
    expect(r.final.ads).toBe(0);
    expect(r.final.incomeMultiple).toBe(4.5);
  });

  it("LTV uses Home Report value (Scottish lending rule)", () => {
    const r = runAffordability({
      applicants: 1,
      income1: 68000,
      income2: 0,
      savings: 20000,
      monthlyCommitments: 0,
      comfortPct: 0.28,
      overbidPct: 0.05,
      interestRate: 4.5,
      mortgageTermYears: 30,
      buyerType: "ftb",
      depositPct: 0.05,
    });

    // Scottish lenders price against the Home Report, NOT the offer price.
    const expectedLtv = (r.final.mortgageAmount / r.final.homeReportValue) * 100;
    expect(r.final.ltv).toBeCloseTo(expectedLtv, 1);
  });
});

describe("Monotonicity guarantees", () => {
  const base = {
    applicants: 1 as const,
    income1: 50000,
    income2: 0,
    savings: 30000,
    monthlyCommitments: 0,
    comfortPct: 0.25,
    overbidPct: 0.05,
    interestRate: 4.0,
    mortgageTermYears: 30,
    buyerType: "ftb" as const,
  };

  it("comfort ↑ → budget ↑ or flat", () => {
    const lo = runAffordability({ ...base, comfortPct: 0.20 });
    const hi = runAffordability({ ...base, comfortPct: 0.28 });
    expect(hi.final.homeReportValue).toBeGreaterThanOrEqual(
      lo.final.homeReportValue - 1,
    );
  });

  it("overbid ↑ → budget ↓ or flat", () => {
    const lo = runAffordability({ ...base, overbidPct: 0.03 });
    const hi = runAffordability({ ...base, overbidPct: 0.10 });
    expect(hi.final.homeReportValue).toBeLessThanOrEqual(
      lo.final.homeReportValue + 1,
    );
  });

  it("savings ↑ → budget ↑ or flat", () => {
    const lo = runAffordability({ ...base, savings: 20000 });
    const hi = runAffordability({ ...base, savings: 50000 });
    expect(hi.final.homeReportValue).toBeGreaterThanOrEqual(
      lo.final.homeReportValue - 1,
    );
  });

  it("income ↑ → budget ↑ or flat", () => {
    const lo = runAffordability({ ...base, income1: 40000 });
    const hi = runAffordability({ ...base, income1: 70000 });
    expect(hi.final.homeReportValue).toBeGreaterThanOrEqual(
      lo.final.homeReportValue - 1,
    );
  });
});

describe("Commitments", () => {
  it("reduce income ceiling but not cash ceiling", () => {
    const common = {
      applicants: 1 as const,
      income1: 50000,
      income2: 0,
      savings: 100000,
      comfortPct: 0.30,
      overbidPct: 0.05,
      interestRate: 4.0,
      mortgageTermYears: 30,
      buyerType: "ftb" as const,
    };
    const a = runAffordability({ ...common, monthlyCommitments: 0 });
    const b = runAffordability({ ...common, monthlyCommitments: 500 });
    expect(b.ceilings.income).toBeLessThan(a.ceilings.income);
    expect(b.ceilings.cash).toBeCloseTo(a.ceilings.cash, 0);
  });
});

describe("ADS", () => {
  const common = {
    applicants: 1 as const,
    income1: 80000,
    income2: 0,
    savings: 50000,
    monthlyCommitments: 0,
    comfortPct: 0.25,
    overbidPct: 0.05,
    interestRate: 4.0,
    mortgageTermYears: 30,
  };

  it("applies for additional dwelling", () => {
    const r = runAffordability({ ...common, savings: 150000, buyerType: "additional" });
    expect(r.final.ads).toBeGreaterThan(0);
  });

  it("zero for FTB and mover", () => {
    expect(runAffordability({ ...common, buyerType: "ftb" }).final.ads).toBe(0);
    expect(runAffordability({ ...common, buyerType: "mover" }).final.ads).toBe(0);
  });
});

describe("Explore mode", () => {
  it("computes costs for a fixed HR — overbid is cash (Scottish)", () => {
    const e = runExplore({
      homeReport: 200000,
      depositPct: 10,
      overbidPct: 5,
      rate: 4.0,
      term: 30,
      savings: 40000,
      buyerType: "ftb",
    });
    expect(e.depositCash).toBe(20000);
    expect(e.overbidCash).toBe(10000);
    expect(e.mortgageAmount).toBe(180000);
    expect(e.offerPrice).toBe(210000);
    expect(e.totalCashNeeded).toBe(20000 + 10000 + e.lbtt + 3000);
    expect(e.monthlyPayment).toBeGreaterThan(800);
    expect(e.lbtt).toBeGreaterThan(0);
  });

  it("flags LTV > 95%", () => {
    const e = runExplore({
      homeReport: 200000,
      depositPct: 3,
      overbidPct: 0,
      rate: 4.0,
      term: 30,
      savings: 10000,
      buyerType: "ftb",
    });
    expect(e.ltvTooHigh).toBe(true);
  });
});
