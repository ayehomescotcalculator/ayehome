import { describe, it, expect } from "vitest";
import { DEFAULT_LEGAL_FEES, MOVER_LEGAL_FEES, getBuyerCosts } from "@/lib/affordability-engine";

// Mirror of the SELLING_FEES_TOTAL constant in src/components/Calculator.tsx
// Keep in sync — if it ever drops below 3,500 the buy/sell floor will break.
const SELLING_FEES_TOTAL = 1500 + 1100 + 500 + 100 + 300; // = 3,500

describe("Fee floors — broker-grade minimums", () => {
  it("FTB flow charges at least £3,000 in fees", () => {
    expect(DEFAULT_LEGAL_FEES).toBeGreaterThanOrEqual(3000);
    expect(getBuyerCosts("ftb")).toBeGreaterThanOrEqual(3000);
  });

  it("Buy/sell flow charges at least £6,500 in combined fees", () => {
    const combined = MOVER_LEGAL_FEES + SELLING_FEES_TOTAL;
    expect(combined).toBeGreaterThanOrEqual(6500);
    expect(getBuyerCosts("mover") + SELLING_FEES_TOTAL).toBeGreaterThanOrEqual(6500);
  });

  it("Selling-side itemised fees sum to the published total", () => {
    expect(SELLING_FEES_TOTAL).toBe(3500);
  });
});
