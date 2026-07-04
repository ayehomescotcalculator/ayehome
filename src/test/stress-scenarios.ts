/**
 * Deterministic scenario generator for the 100-scenario stress harness.
 * Produces a stable cartesian sample across income, savings, commitments,
 * buyer type and region overbid %. Order is fixed across runs.
 */

import type { AffordabilityInput, BuyerType } from "@/lib/affordability-engine";

export interface StressScenario {
  id: string;
  profile: string;
  region: { name: string; overbidPct: number };
  archetype: "impossible" | "cash-bound" | "income-bound" | "comfort-bound" | "healthy";
  input: AffordabilityInput;
}

const INCOMES = [15000, 25000, 35000, 50000, 75000, 110000];
const SAVINGS = [0, 5000, 15000, 30000, 75000, 150000];
const COMMITMENTS = [0, 150, 400, 800];
const BUYERS: BuyerType[] = ["ftb", "mover", "additional"];
const REGIONS = [
  { name: "Edinburgh", overbidPct: 0.12 },
  { name: "Glasgow", overbidPct: 0.08 },
  { name: "Aberdeen", overbidPct: 0.03 },
  { name: "Rural", overbidPct: 0.05 },
];

function tagArchetype(inp: AffordabilityInput): StressScenario["archetype"] {
  const totalIncome = inp.income1 + (inp.applicants === 2 ? inp.income2 : 0);
  const cash = inp.savings;
  if (totalIncome < 18000 && cash < 8000) return "impossible";
  if (cash < 10000) return "cash-bound";
  if (totalIncome < 30000) return "income-bound";
  if (inp.comfortPct < 0.2) return "comfort-bound";
  return "healthy";
}

export function generateScenarios(): StressScenario[] {
  const out: StressScenario[] = [];
  let idx = 0;

  // Deterministic cartesian-ish sweep — pick combinations to reach >= 100 unique.
  for (const buyer of BUYERS) {
    for (const region of REGIONS) {
      for (let i = 0; i < INCOMES.length; i++) {
        for (let j = 0; j < SAVINGS.length; j++) {
          if ((i + j) % 2 !== idx % 2) continue; // sparse but reproducible
          const applicants: 1 | 2 = (i + j) % 3 === 0 ? 2 : 1;
          const income1 = INCOMES[i];
          const income2 = applicants === 2 ? INCOMES[Math.max(0, i - 1)] : 0;
          const commitments = COMMITMENTS[(i + j) % COMMITMENTS.length];

          const input: AffordabilityInput = {
            applicants,
            income1,
            income2,
            savings: SAVINGS[j],
            monthlyCommitments: commitments,
            comfortPct: 0.25,
            overbidPct: region.overbidPct,
            interestRate: 4.5,
            mortgageTermYears: 30,
            buyerType: buyer,
            depositPct: 0.05,
            ...(buyer !== "ftb"
              ? {
                  estimatedSalePrice: 220000 + (j % 2) * 100000,
                  mortgageRemaining: 80000 * (j % 2),
                  sellingCosts: 4000,
                }
              : {}),
          };

          out.push({
            id: `S${String(++idx).padStart(3, "0")}`,
            profile: `${buyer}/${region.name}/${applicants}p/£${income1 / 1000}k/£${SAVINGS[j] / 1000}k`,
            region,
            archetype: tagArchetype(input),
            input,
          });
        }
      }
    }
  }

  return out;
}
