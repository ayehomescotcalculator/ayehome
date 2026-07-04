import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { calculateMonthlyPayment } from "../../mortgage";

export default defineTool({
  name: "mortgage_payment",
  title: "Mortgage monthly payment",
  description:
    "Calculate the monthly repayment for a capital-and-interest mortgage given principal, annual rate (%) and term in years.",
  inputSchema: {
    principal: z.number().positive().describe("Loan amount in GBP."),
    annualRate: z.number().min(0).describe("Annual interest rate as a percentage, e.g. 4.5"),
    termYears: z.number().int().positive().describe("Mortgage term in years, e.g. 30"),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ principal, annualRate, termYears }) => {
    const monthly = calculateMonthlyPayment(principal, annualRate, termYears);
    const total = Math.round(monthly * termYears * 12);
    const interest = total - principal;
    return {
      content: [
        {
          type: "text",
          text: `Monthly: £${monthly.toLocaleString()} · Total paid: £${total.toLocaleString()} · Interest: £${interest.toLocaleString()}`,
        },
      ],
      structuredContent: { monthly, totalPaid: total, totalInterest: interest },
    };
  },
});
