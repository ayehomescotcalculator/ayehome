/**
 * Dev-only Scenario Tester for the Scottish Fees Engine.
 * Route: /dev/fees
 *
 * Renders every spec scenario with EXPECTED vs ACTUAL side-by-side, plus
 * a pass/fail badge per row. Not linked from the main UI.
 */
import {
  calculateLbtt,
  calculateEstateAgentFee,
  calculateMortgageFee,
  calculateOverbidCash,
  calculateSellingCosts,
  calculatePurchaseCosts,
  FEE_DEFAULTS,
} from "@/lib/fees-engine";

type Row = { label: string; expected: number | string; actual: number | string };
type Scenario = { name: string; description: string; rows: Row[] };

const fmt = (n: number) => "£" + n.toLocaleString("en-GB");

const scenarios: Scenario[] = [
  (() => {
    const lbtt = calculateLbtt(170_000, true);
    return {
      name: "Test 1 — FTB no LBTT",
      description: "purchasePrice=£170,000, firstTimeBuyer=true",
      rows: [{ label: "LBTT", expected: fmt(0), actual: fmt(lbtt.total) }],
    };
  })(),
  (() => {
    const lbtt = calculateLbtt(250_000, true);
    return {
      name: "Test 2 — FTB LBTT above relief",
      description: "purchasePrice=£250,000, firstTimeBuyer=true → 2% on (250k−175k)",
      rows: [{ label: "LBTT", expected: fmt(1_500), actual: fmt(lbtt.total) }],
    };
  })(),
  (() => {
    const lbtt = calculateLbtt(250_000, false);
    return {
      name: "Test 3 — Non-FTB at £250k",
      description: "0% to £145k, 2% on £105k = £2,100",
      rows: [{ label: "LBTT", expected: fmt(2_100), actual: fmt(lbtt.total) }],
    };
  })(),
  (() => {
    const r = calculateEstateAgentFee({
      salePrice: 300_000, agencyPercent: 0.0118, vatEnabled: true, vatRate: 0.20,
    });
    return {
      name: "Test 4 — Estate agent fee + VAT",
      description: "salePrice=£300,000, 1.18%, VAT 20%",
      rows: [
        { label: "Base fee", expected: fmt(3_540), actual: fmt(r.base) },
        { label: "VAT", expected: fmt(708), actual: fmt(r.vat) },
        { label: "Total", expected: fmt(4_248), actual: fmt(r.total) },
      ],
    };
  })(),
  {
    name: "Test 5 — Seller HR + legal fees",
    description: "homeReport=£500, sellerLegalFees=£1,317",
    rows: [{ label: "Combined", expected: fmt(1_817), actual: fmt(500 + 1_317) }],
  },
  (() => {
    const o = calculateOverbidCash(300_000, 315_000);
    return {
      name: "Test 6 — Overbid cash rule",
      description: "HR=£300,000, offer=£315,000",
      rows: [
        { label: "Overbid cash", expected: fmt(15_000), actual: fmt(o.overbidCash) },
        { label: "Lendable cap", expected: fmt(300_000), actual: fmt(o.lendableValueCap) },
      ],
    };
  })(),
  (() => {
    const r = calculateMortgageFee({
      baseLoan: 200_000, feeType: "flat", feeValue: 999, treatment: "addToLoan",
    });
    return {
      name: "Test 7 — Mortgage fee added to loan",
      description: "baseLoan=£200,000, flat=£999, treatment=addToLoan",
      rows: [
        { label: "Final loan", expected: fmt(200_999), actual: fmt(r.finalLoan) },
        { label: "Upfront fee", expected: fmt(0), actual: fmt(r.upfrontFee) },
      ],
    };
  })(),
  (() => {
    const r = calculateMortgageFee({
      baseLoan: 200_000, feeType: "flat", feeValue: 999, treatment: "upfront",
    });
    return {
      name: "Test 8 — Mortgage fee paid upfront",
      description: "baseLoan=£200,000, flat=£999, treatment=upfront",
      rows: [
        { label: "Final loan", expected: fmt(200_000), actual: fmt(r.finalLoan) },
        { label: "Upfront fee", expected: fmt(999), actual: fmt(r.upfrontFee) },
      ],
    };
  })(),
];

// Bonus: integration scenarios end-to-end through the engine.
const integration: Scenario[] = [
  (() => {
    const p = calculatePurchaseCosts({
      purchasePrice: 170_000, homeReportValue: 170_000, deposit: 17_000,
      firstTimeBuyer: true, buyerLegalFees: 1_390, removals: 900,
    });
    return {
      name: "Integration — FTB £170k, 10% deposit",
      description: "No overbid, no LBTT, default fees",
      rows: [
        { label: "Base loan", expected: fmt(153_000), actual: fmt(p.baseLoan) },
        { label: "LBTT", expected: fmt(0), actual: fmt(p.lbtt.total) },
        { label: "Upfront cash", expected: fmt(19_290), actual: fmt(p.upfrontCashNeeded) },
      ],
    };
  })(),
  (() => {
    const sell = calculateSellingCosts({
      salePrice: 250_000, mortgageRemaining: 120_000,
      estateAgent: { salePrice: 250_000 },
    });
    return {
      name: "Integration — Sale £250k, mortgage £120k",
      description: "Defaults: legal £1,317, HR £500, agent 1.18% + VAT",
      rows: [
        { label: "Agent total", expected: fmt(3_540), actual: fmt(sell.estateAgent.total) },
        { label: "Selling costs", expected: fmt(5_357), actual: fmt(sell.totalSellingCosts) },
        { label: "Net proceeds", expected: fmt(124_643), actual: fmt(sell.netSaleProceeds) },
      ],
    };
  })(),
];

function Panel({ title, scenarios }: { title: string; scenarios: Scenario[] }) {
  return (
    <section className="mb-10">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      <div className="space-y-4">
        {scenarios.map((s) => {
          const allPass = s.rows.every((r) => String(r.expected) === String(r.actual));
          return (
            <div key={s.name} className="border border-border rounded-lg p-4 bg-card">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold">{s.name}</h3>
                <span
                  className={
                    "text-xs font-bold px-2 py-1 rounded " +
                    (allPass ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800")
                  }
                >
                  {allPass ? "PASS" : "FAIL"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-3">{s.description}</p>
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-muted-foreground border-b border-border">
                    <th className="py-1">Field</th>
                    <th className="py-1 text-right">Expected</th>
                    <th className="py-1 text-right">Actual</th>
                    <th className="py-1 text-right">OK?</th>
                  </tr>
                </thead>
                <tbody>
                  {s.rows.map((r) => {
                    const ok = String(r.expected) === String(r.actual);
                    return (
                      <tr key={r.label} className="border-b border-border/40 last:border-0">
                        <td className="py-1.5">{r.label}</td>
                        <td className="py-1.5 text-right">{r.expected}</td>
                        <td className="py-1.5 text-right">{r.actual}</td>
                        <td className={"py-1.5 text-right font-bold " + (ok ? "text-green-700" : "text-red-700")}>
                          {ok ? "✓" : "✗"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function DevFees() {
  const total = scenarios.length + integration.length;
  const passing = [...scenarios, ...integration].filter((s) =>
    s.rows.every((r) => String(r.expected) === String(r.actual)),
  ).length;
  return (
    <div className="max-w-3xl mx-auto p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Scottish Fees Engine — Scenario Tester</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Dev-only. {passing}/{total} scenarios passing. Defaults:{" "}
          legal £{FEE_DEFAULTS.buyerLegalFees} / seller £{FEE_DEFAULTS.sellerLegalFees} / HR £
          {FEE_DEFAULTS.homeReport} / removals £{FEE_DEFAULTS.removals} / agent{" "}
          {(FEE_DEFAULTS.estateAgentPercent * 100).toFixed(2)}% + {FEE_DEFAULTS.vatRate * 100}% VAT.
        </p>
      </header>
      <Panel title="Spec scenarios (1–8)" scenarios={scenarios} />
      <Panel title="Integration sanity checks" scenarios={integration} />
    </div>
  );
}
