/**
 * Fees Engine — 8 scenarios from the controlled spec.
 * Each test asserts the EXACT expected output. No tolerances.
 */
import { describe, it, expect } from "vitest";
import {
  calculateLbtt,
  calculateEstateAgentFee,
  calculateMortgageFee,
  calculateOverbidCash,
  calculateSellingCosts,
  calculatePurchaseCosts,
} from "@/lib/fees-engine";

describe("Fees Engine — controlled spec scenarios", () => {
  it("Test 1: FTB no LBTT (£170k)", () => {
    const lbtt = calculateLbtt(170_000, true);
    expect(lbtt.total).toBe(0);
  });

  it("Test 2: FTB LBTT above relief threshold (£250k)", () => {
    // 0% up to 175,000; 2% on next 75,000 = 1,500
    const lbtt = calculateLbtt(250_000, true);
    expect(lbtt.total).toBe(1_500);
  });

  it("Test 3: Standard non-FTB (£250k)", () => {
    // 0% up to 145,000; 2% on next 105,000 = 2,100
    const lbtt = calculateLbtt(250_000, false);
    expect(lbtt.total).toBe(2_100);
  });

  it("Test 4: Estate agent fee with VAT (£300k @ 1.18% + 20%)", () => {
    const r = calculateEstateAgentFee({
      salePrice: 300_000,
      agencyPercent: 0.0118,
      vatEnabled: true,
      vatRate: 0.20,
    });
    expect(r.base).toBe(3_540);
    expect(r.vat).toBe(708);
    expect(r.total).toBe(4_248);
  });

  it("Test 5: Seller Home Report + legal fees", () => {
    const s = calculateSellingCosts({
      salePrice: 0,            // isolate the two fees
      mortgageRemaining: 0,
      sellerLegalFees: 1_317,
      homeReport: 500,
      estateAgent: { salePrice: 0, agencyPercent: 0 },
    });
    expect(s.sellerLegalFees + s.homeReport).toBe(1_817);
  });

  it("Test 6: Overbid cash rule (HR £300k, offer £315k)", () => {
    const o = calculateOverbidCash(300_000, 315_000);
    expect(o.overbidCash).toBe(15_000);
    expect(o.lendableValueCap).toBe(300_000);
  });

  it("Test 7: Mortgage fee added to loan (£200k + £999)", () => {
    const r = calculateMortgageFee({
      baseLoan: 200_000,
      feeType: "flat",
      feeValue: 999,
      treatment: "addToLoan",
    });
    expect(r.finalLoan).toBe(200_999);
    expect(r.upfrontFee).toBe(0);
    expect(r.addedToLoan).toBe(999);
  });

  it("Test 8: Mortgage fee paid upfront (£200k + £999)", () => {
    const r = calculateMortgageFee({
      baseLoan: 200_000,
      feeType: "flat",
      feeValue: 999,
      treatment: "upfront",
    });
    expect(r.finalLoan).toBe(200_000);
    expect(r.upfrontFee).toBe(999);
    expect(r.addedToLoan).toBe(0);
  });
});

describe("Fees Engine — integration sanity", () => {
  it("FTB purchase at HR (£170k, 10% deposit) — no overbid, no LBTT", () => {
    const r = calculatePurchaseCosts({
      purchasePrice: 170_000,
      homeReportValue: 170_000,
      deposit: 17_000,
      firstTimeBuyer: true,
      buyerLegalFees: 1_390,
      removals: 900,
    });
    expect(r.overbid.overbidCash).toBe(0);
    expect(r.lbtt.total).toBe(0);
    expect(r.baseLoan).toBe(153_000);
    expect(r.upfrontCashNeeded).toBe(17_000 + 0 + 0 + 1_390 + 900);
  });

  it("Non-FTB overbid (HR £300k, offer £315k, 10% deposit on HR)", () => {
    const r = calculatePurchaseCosts({
      purchasePrice: 315_000,
      homeReportValue: 300_000,
      deposit: 30_000,
      firstTimeBuyer: false,
    });
    expect(r.overbid.overbidCash).toBe(15_000);
    expect(r.baseLoan).toBe(270_000);     // capped at HR, not offer
    // LBTT non-FTB on £315k: 2,100 (full 2% band) + (315k-250k)*5% = 2,100 + 3,250 = 5,350
    expect(r.lbtt.total).toBe(5_350);
  });

  it("Mortgage fee mutual exclusion: never both upfront AND in loan", () => {
    const r = calculateMortgageFee({
      baseLoan: 200_000, feeType: "flat", feeValue: 999, treatment: "addToLoan",
    });
    expect(r.upfrontFee === 0 || r.addedToLoan === 0).toBe(true);
  });
});
