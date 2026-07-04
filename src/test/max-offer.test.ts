import { describe, it, expect } from "vitest";
import { runAffordability, type AffordabilityInput } from "@/lib/affordability-engine";

const base: AffordabilityInput = {
  applicants: 1,
  income1: 40000,
  income2: 0,
  savings: 30000,
  monthlyCommitments: 0,
  comfortPct: 0.25,
  overbidPct: 0.07,
  interestRate: 4.0,
  mortgageTermYears: 30,
  buyerType: "ftb",
  depositPct: 0.05,
};

describe("Max Offer engine", () => {
  it("cash surplus: max offer exceeds comfort/recommended and uses full borrowing", () => {
    const r = runAffordability(base);
    expect(r.maxOffer.offerPrice).toBeGreaterThan(r.final.offerPrice);
    // mortgage should be approximately income-capped
    expect(r.maxOffer.mortgageAmount).toBeLessThanOrEqual(r.incomeMortgageMax + 1);
    expect(r.maxOffer.mortgageAmount).toBeGreaterThan(r.incomeMortgageMax - 500);
    // effective deposit > minimum 5%
    expect(r.maxOffer.depositPct).toBeGreaterThan(5);
    // LTV cap respected
    expect(r.maxOffer.ltv).toBeLessThanOrEqual(95.01);
    // cash buffer respected
    expect(r.maxOffer.cashRemaining).toBeGreaterThanOrEqual(999);
  });

  it("cash-bound: low savings binds at cash floor", () => {
    const r = runAffordability({ ...base, income1: 200000, savings: 15000 });
    expect(r.maxOffer.binding === "cash" || r.maxOffer.binding === "both").toBe(true);
    expect(r.maxOffer.cashRemaining).toBeGreaterThanOrEqual(999);
  });

  it("monotonic: more savings → higher max offer", () => {
    const lo = runAffordability({ ...base, savings: 20000 });
    const hi = runAffordability({ ...base, savings: 50000 });
    expect(hi.maxOffer.offerPrice).toBeGreaterThanOrEqual(lo.maxOffer.offerPrice - 1);
  });

  it("monotonic: more income → higher max offer", () => {
    const lo = runAffordability({ ...base, income1: 30000 });
    const hi = runAffordability({ ...base, income1: 60000 });
    expect(hi.maxOffer.offerPrice).toBeGreaterThanOrEqual(lo.maxOffer.offerPrice - 1);
  });

  it("monotonic: more overbid → lower max offer", () => {
    const lo = runAffordability({ ...base, overbidPct: 0.03 });
    const hi = runAffordability({ ...base, overbidPct: 0.10 });
    expect(hi.maxOffer.offerPrice).toBeLessThanOrEqual(lo.maxOffer.offerPrice + 1);
  });
});
