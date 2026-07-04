import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { runAffordability } from "../../affordability-engine";

export default defineTool({
  name: "scottish_affordability",
  title: "Scottish home affordability",
  description:
    "Run the AyeHome Scottish affordability engine. Returns the realistic Home Report ceiling you can buy at, taking income, comfort spending, savings, LBTT, overbids and buying costs into account. Scottish market: mortgages are capped at the Home Report value; overbids are paid 100% in cash.",
  inputSchema: {
    applicants: z.union([z.literal(1), z.literal(2)]).describe("Number of applicants (1 or 2)."),
    income1: z.number().min(0).describe("Applicant 1 gross annual income (GBP)."),
    income2: z.number().min(0).default(0).describe("Applicant 2 gross annual income (GBP). Use 0 for solo."),
    savings: z.number().min(0).describe("Total cash savings available (GBP)."),
    monthlyCommitments: z
      .number()
      .min(0)
      .default(0)
      .describe("Monthly credit commitments (loans, cards, car finance)."),
    buyerType: z
      .enum(["ftb", "mover", "additional"])
      .describe("ftb = first-time buyer, mover = home mover, additional = buying additional/BTL property."),
    comfortPct: z
      .number()
      .min(0.1)
      .max(0.4)
      .default(0.25)
      .describe("Share of take-home used for housing (decimal, e.g. 0.25 = 25%)."),
    overbidPct: z
      .number()
      .min(0)
      .max(0.3)
      .default(0.05)
      .describe("Overbid over Home Report as decimal (e.g. 0.05 = 5%)."),
    depositPct: z.number().min(0.05).max(1).default(0.1).describe("Deposit as decimal of Home Report."),
    interestRate: z.number().min(0).default(4.5).describe("Mortgage annual rate (%)."),
    mortgageTermYears: z.number().int().positive().default(30).describe("Mortgage term in years."),
    estimatedSalePrice: z.number().min(0).optional().describe("For movers: expected sale price of current home."),
    mortgageRemaining: z.number().min(0).optional().describe("For movers: outstanding mortgage balance."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: (input) => {
    const result = runAffordability({
      applicants: input.applicants,
      income1: input.income1,
      income2: input.income2,
      savings: input.savings,
      monthlyCommitments: input.monthlyCommitments,
      comfortPct: input.comfortPct,
      overbidPct: input.overbidPct,
      interestRate: input.interestRate,
      mortgageTermYears: input.mortgageTermYears,
      buyerType: input.buyerType,
      depositPct: input.depositPct,
      estimatedSalePrice: input.estimatedSalePrice,
      mortgageRemaining: input.mortgageRemaining,
    });

    const hr = Math.round(result.final.homeReportValue);
    const summary = [
      `Realistic Home Report ceiling: £${hr.toLocaleString()}`,
      `Offer price (incl. overbid): £${Math.round(result.final.offerPrice).toLocaleString()}`,
      `Mortgage: £${Math.round(result.final.mortgageAmount).toLocaleString()} · Monthly: £${Math.round(result.final.monthlyPayment).toLocaleString()}`,
      `Binding constraint: ${result.ceilings.binding}`,
      `Income ceiling: £${Math.round(result.ceilings.income).toLocaleString()}`,
      `Comfort ceiling: £${Math.round(result.ceilings.comfort).toLocaleString()}`,
      `Cash ceiling: £${Math.round(result.ceilings.cash).toLocaleString()}`,
    ].join("\n");

    return {
      content: [{ type: "text", text: summary }],
      structuredContent: result as unknown as Record<string, unknown>,
    };
  },
});
