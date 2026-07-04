import { defineMcp } from "@lovable.dev/mcp-js";
import calculateLbttTool from "./tools/calculate-lbtt";
import mortgagePaymentTool from "./tools/mortgage-payment";
import affordabilityTool from "./tools/affordability";

export default defineMcp({
  name: "ayehome-mcp",
  title: "AyeHome — Scottish Home Affordability",
  version: "0.1.0",
  instructions:
    "Tools for realistic Scottish property affordability. Use `scottish_affordability` to estimate the Home Report ceiling a buyer can realistically afford (accounts for LBTT, overbids paid in cash, and buying costs). Use `calculate_lbtt` for the Scottish Land and Buildings Transaction Tax on a purchase price. Use `mortgage_payment` for standard capital-and-interest monthly payments.",
  tools: [affordabilityTool, calculateLbttTool, mortgagePaymentTool],
});
