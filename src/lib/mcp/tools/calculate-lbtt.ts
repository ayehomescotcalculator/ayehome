import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { calculateLBTT } from "../../mortgage";

export default defineTool({
  name: "calculate_lbtt",
  title: "Calculate Scottish LBTT",
  description:
    "Calculate Land and Buildings Transaction Tax (LBTT) for a Scottish property purchase, with optional First-Time Buyer relief.",
  inputSchema: {
    price: z.number().positive().describe("Purchase price of the property in GBP."),
    firstTimeBuyer: z
      .boolean()
      .default(false)
      .describe("Whether First-Time Buyer relief applies (£175k nil-rate threshold)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ price, firstTimeBuyer }) => {
    const lbtt = calculateLBTT(price, firstTimeBuyer);
    const summary = `LBTT on £${price.toLocaleString()} (${firstTimeBuyer ? "FTB" : "standard"}): £${lbtt.toLocaleString()}`;
    return {
      content: [{ type: "text", text: summary }],
      structuredContent: { price, firstTimeBuyer, lbtt },
    };
  },
});
