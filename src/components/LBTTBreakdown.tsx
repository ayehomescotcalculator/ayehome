import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/mortgage";
import { Receipt } from "lucide-react";

interface LBTTBreakdownProps {
  price: number;
  isFirstTimeBuyer: boolean;
}

export function LBTTBreakdown({ price, isFirstTimeBuyer }: LBTTBreakdownProps) {
  const bands = isFirstTimeBuyer
    ? [
        { from: 0, to: 175000, rate: 0, label: "Up to £175,000" },
        { from: 175000, to: 250000, rate: 2, label: "£175,001 – £250,000" },
        { from: 250000, to: 325000, rate: 5, label: "£250,001 – £325,000" },
        { from: 325000, to: 750000, rate: 10, label: "£325,001 – £750,000" },
        { from: 750000, to: Infinity, rate: 12, label: "Over £750,000" },
      ]
    : [
        { from: 0, to: 145000, rate: 0, label: "Up to £145,000" },
        { from: 145000, to: 250000, rate: 2, label: "£145,001 – £250,000" },
        { from: 250000, to: 325000, rate: 5, label: "£250,001 – £325,000" },
        { from: 325000, to: 750000, rate: 10, label: "£325,001 – £750,000" },
        { from: 750000, to: Infinity, rate: 12, label: "Over £750,000" },
      ];

  let totalTax = 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Receipt className="h-4 w-4 text-secondary" />
          LBTT Breakdown {isFirstTimeBuyer && "(First Time Buyer Relief)"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {bands.map((band) => {
            if (price <= band.from) return null;
            const taxable = Math.min(price, band.to) - band.from;
            const tax = Math.round(taxable * (band.rate / 100));
            totalTax += tax;
            return (
              <div key={band.label} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {band.label} <span className="text-xs">({band.rate}%)</span>
                </span>
                <span className="font-medium">{formatCurrency(tax)}</span>
              </div>
            );
          })}
          <div className="border-t pt-2 mt-2 flex justify-between font-semibold">
            <span>Total LBTT</span>
            <span className="text-secondary">{formatCurrency(totalTax)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
