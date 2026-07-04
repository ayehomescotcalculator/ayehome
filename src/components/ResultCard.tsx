import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ResultCardProps {
  label: string;
  value: string;
  sublabel?: string;
  variant?: "default" | "primary" | "success" | "highlight";
  icon?: React.ReactNode;
}

export function ResultCard({ label, value, sublabel, variant = "default", icon }: ResultCardProps) {
  return (
    <Card
      className={cn(
        "p-5 border transition-all animate-fade-in-up",
        variant === "primary" && "bg-primary border-primary",
        variant === "success" && "bg-success border-success",
        variant === "highlight" && "bg-highlight border-highlight",
        variant === "default" && "bg-card"
      )}
    >
      <div className="flex items-start gap-3">
        {icon && (
          <div
            className={cn(
              "mt-0.5 rounded-lg p-2",
              variant === "default" ? "bg-muted" : "bg-background/20"
            )}
          >
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <p
            className={cn(
              "text-xs font-medium uppercase tracking-wider",
              variant === "default" ? "text-muted-foreground" : "text-primary-foreground/80"
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              "text-2xl font-heading font-bold mt-0.5 truncate",
              variant === "default" ? "text-foreground" : "text-primary-foreground"
            )}
          >
            {value}
          </p>
          {sublabel && (
            <p
              className={cn(
                "text-xs mt-1",
                variant === "default" ? "text-muted-foreground" : "text-primary-foreground/70"
              )}
            >
              {sublabel}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
