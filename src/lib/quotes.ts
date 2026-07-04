import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/mortgage";

/**
 * Map a combined household income to a privacy-preserving band.
 * Used for anonymous broker lead submissions — we share a range, never the exact figure.
 */
export function toIncomeBand(totalIncome: number): string {
  if (totalIncome <= 50000) return "£0–£50k";
  if (totalIncome <= 100000) return "£51k–£100k";
  if (totalIncome <= 150000) return "£101k–£150k";
  if (totalIncome <= 200000) return "£151k–£200k";
  if (totalIncome <= 250000) return "£201k–£250k";
  if (totalIncome <= 300000) return "£251k–£300k";
  return "£300k+";
}

interface QuoteData {
  buyerType: string;
  applicants: number;
  salary1: number;
  salary2: number;
  deposit: number;
  comfortLevel: string;
  maxProperty: number;
  monthlyPayment: number;
  lbtt: number;
  monthlyTakeHome: number;
  cashBuffer: number;
}

export async function saveQuote(data: QuoteData): Promise<{ success: boolean; error?: string }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not signed in" };

  const { error } = await supabase.from("saved_quotes").insert({
    user_id: user.id,
    buyer_type: data.buyerType,
    applicants: data.applicants,
    salary1: data.salary1,
    salary2: data.salary2,
    deposit: data.deposit,
    comfort_level: data.comfortLevel,
    max_property: data.maxProperty,
    monthly_payment: data.monthlyPayment,
    lbtt: data.lbtt,
    monthly_take_home: data.monthlyTakeHome,
    cash_buffer: data.cashBuffer,
  });

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function loadQuotes() {
  const { data, error } = await supabase
    .from("saved_quotes")
    .select("*")
    .order("created_at", { ascending: false });
  return { data, error };
}

export async function deleteQuote(id: string) {
  return supabase.from("saved_quotes").delete().eq("id", id);
}
