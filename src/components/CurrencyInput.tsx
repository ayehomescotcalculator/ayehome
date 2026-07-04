import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useCallback } from "react";

interface CurrencyInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /**
   * Sample-number ghost text is intentionally NOT supported.
   * Empty inputs always show a plain "0" so users never mistake
   * a placeholder for a pre-filled real value.
   */
  placeholder?: string;
  id: string;
  hint?: string;
}

function formatWithCommas(num: number): string {
  return num.toLocaleString("en-GB");
}

function parseCommaNumber(str: string): number {
  return Number(str.replace(/,/g, "")) || 0;
}

export function CurrencyInput({ label, value, onChange, id, hint }: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState("");

  const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    setDisplayValue(value > 0 ? String(value) : "");
    // Select all so the placeholder "0" is instantly overwritten on type.
    requestAnimationFrame(() => e.target.select());
  }, [value]);

  const handleBlur = useCallback(() => {
    setFocused(false);
    const parsed = parseCommaNumber(displayValue);
    onChange(parsed);
  }, [displayValue, onChange]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    setDisplayValue(raw);
    onChange(Number(raw) || 0);
  }, [onChange]);

  // Empty state ALWAYS shows "0" — never a faux pre-filled sample number.
  const shown = focused ? displayValue : value > 0 ? formatWithCommas(value) : "";

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">£</span>
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          value={shown}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder="0"
          className="pl-7 h-11 font-medium"
        />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
