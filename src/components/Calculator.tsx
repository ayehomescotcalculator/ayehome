// Calculator v11 — dynamic slider ranges, in-app save, updated headline
import React, { useState, useMemo, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CurrencyInput } from "@/components/CurrencyInput";

import { SideRails } from "@/components/SideRails";

import { useAuth } from "@/hooks/useAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { saveQuote, toIncomeBand } from "@/lib/quotes";
import { SCOTTISH_REGIONS, getRegionByKey, getRightmoveSearchUrl } from "@/lib/scottish-regions";
import { generateBrokerSnapshot } from "@/lib/broker-pdf";
import {
  calculateMonthlyPayment,
  calculatePrincipalFromPayment,
  calculateMonthlyTakeHome,
  calculateLBTT,
  formatCurrency,
} from "@/lib/mortgage";
import {
  runAffordability,
  runExplore,
  solveHomeReportFromMonthly,
  classifyLifestyle,
  getPurchasePower,
  getBorrowingCapacity,
  DEFAULT_LEGAL_FEES,
  DEFAULT_RATE,
  DEFAULT_TERM,
  type BuyerType,
  type ExploreResult,
  type LifestyleZone,
} from "@/lib/affordability-engine";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Home,
  Building2,
  ArrowRight,
  ArrowLeft,
  Save,
  RefreshCw,
  Info,
  LogIn,
  BookOpen,
  LogOut,
  MapPin,
  ChevronDown,
  Merge,
  Phone,
  Shield,
  Check,
  Landmark,
  PiggyBank,
  TrendingUp,
  Receipt,
  FileText,
  Wallet,
  Pencil,
  CheckCircle2,
} from "lucide-react";

// ─── BUYER FLOW TYPES ───
type BuyerFlow = "ftb" | "selling" | "btl";
const FLOW_LABELS: Record<BuyerFlow, { title: string; desc: string; icon: React.ReactNode }> = {
  ftb:           { title: "First-time buyer / buying without selling", desc: "I'm buying a home and don't have one to sell",        icon: <Home className="h-5 w-5 text-muted-foreground" /> },
  selling:       { title: "Selling and buying",           desc: "I'm selling my home to fund my next purchase",                  icon: <Merge className="h-5 w-5 text-muted-foreground" /> },
  btl:           { title: "Buy-to-let investor",          desc: "I'm purchasing an investment property",                         icon: <Building2 className="h-5 w-5 text-muted-foreground" /> },
};

// Selling fees — broker-grade benchmark (flat, £3,500 total) so that the
// combined buy + sell fee floor for movers is ≥ £6,500
// (buyer-side DEFAULT_LEGAL_FEES £3,000 + £3,500 sell-side = £6,500):
// Legal £1,500 + Estate-agent commission £1,100 + Home Report £500 + EPC £100 + Marketing £300
const SELLING_LEGAL = 1500;
const SELLING_COMMISSION = 1100;
const SELLING_HOME_REPORT = 500;
const SELLING_EPC = 100;
const SELLING_MARKETING = 300;
const SELLING_FEES_TOTAL =
  SELLING_LEGAL + SELLING_COMMISSION + SELLING_HOME_REPORT + SELLING_EPC + SELLING_MARKETING;

function calcSellingFees(sellingPrice: number): number {
  if (sellingPrice <= 0) return 0;
  return SELLING_FEES_TOTAL;
}

function calcNetEquity(sellingPrice: number, mortgageBalance: number, ercAmount: number = 0): number {
  const fees = calcSellingFees(sellingPrice);
  return Math.max(0, sellingPrice - mortgageBalance - fees - Math.max(0, ercAmount));
}

/** Map UI flow to engine BuyerType */
function toBuyerType(flow: BuyerFlow): BuyerType {
  if (flow === "ftb") return "ftb";
  if (flow === "btl") return "additional";
  return "mover";
}

// ─── STEP DEFINITIONS ───
// New consumer-first flow: question → answer → optional house check.
const BASE_STEPS = ["WHO'S BUYING", "INCOME", "COMMITMENTS", "CASH", "RESULTS", "DECISION", "SIMULATOR", "NEXT STEPS"] as const;
const SELLING_STEPS = ["WHO'S BUYING", "CURRENT PROPERTY", "INCOME", "COMMITMENTS", "CASH", "RESULTS", "DECISION", "SIMULATOR", "NEXT STEPS"] as const;
const STEPS = BASE_STEPS;

type StepName = "WHO'S BUYING" | "CURRENT PROPERTY" | "INCOME" | "COMMITMENTS" | "CASH" | "RESULTS" | "DECISION" | "SIMULATOR" | "NEXT STEPS";

// User-facing labels for the wizard step indicator. Internal `StepName` values
// stay unchanged so persisted state and tests keep working.
const STEP_LABELS: Record<StepName, string> = {
  "WHO'S BUYING": "About you",
  "CURRENT PROPERTY": "Your home",
  "INCOME": "Income",
  "COMMITMENTS": "Debts",
  "CASH": "Cash",
  "RESULTS": "Budget",
  "DECISION": "Check a house",
  "SIMULATOR": "Make it work",
  "NEXT STEPS": "Broker",
};

function fmtPct(n: number) {
  const s = n.toFixed(1);
  return s.endsWith(".0") ? s.slice(0, -2) : s;
}

export function Calculator() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const [step, setStep] = useState(-1);
  const [highestStep, setHighestStep] = useState(0);
  const [buyerFlow, setBuyerFlow] = useState<BuyerFlow>("ftb");
  const [applicants, setApplicants] = useState<1 | 2>(1);
  const [salary1, setSalary1] = useState(0);
  const [salary2, setSalary2] = useState(0);
  const [deposit, setDeposit] = useState(0);
  const [comfortLevel, setComfortLevel] = useState<"conservative" | "balanced" | "stretch">("balanced");
  const comfortPct = comfortLevel === "conservative" ? 15 : comfortLevel === "stretch" ? 30 : 22;
  const [showBrokerForm, setShowBrokerForm] = useState(false);
  const [brokerName, setBrokerName] = useState("");
  const [brokerEmail, setBrokerEmail] = useState("");
  const [brokerPhone, setBrokerPhone] = useState("");
  const [brokerAge, setBrokerAge] = useState("");
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  

  // Save results (in-app)
  const [resultsSaved, setResultsSaved] = useState(false);
  const [openExplainer, setOpenExplainer] = useState<string | null>(null);
  const [showAssumptions, setShowAssumptions] = useState(false);

  // Broker consent
  const [consentData, setConsentData] = useState(false);
  const [consentBroker, setConsentBroker] = useState(false);
  const [regionKey, setRegionKey] = useState("custom");
  const selectedRegion = getRegionByKey(regionKey);

  // Consent
  const [consentGiven, setConsentGiven] = useState(() => {
    try { return sessionStorage.getItem("ayehome_consent") === "1"; } catch { return false; }
  });

  // Debt & commitments
  const [creditCardBalance, setCreditCardBalance] = useState(0);
  const [loanMonthlyPayments, setLoanMonthlyPayments] = useState(0);
  const creditCardCommitment = Math.round(creditCardBalance * 0.03);
  const totalCommitments = creditCardCommitment + loanMonthlyPayments;

  // Property 1 (sell-to-buy)
  const [sellingPrice1, setSellingPrice1] = useState(0);
  const [mortgageBalance1, setMortgageBalance1] = useState(0);
  const [currentRate1, setCurrentRate1] = useState(0);
  const [yearsLeft1, setYearsLeft1] = useState(0);
  const [ercAmount1, setErcAmount1] = useState(0);

  // Property 2 (Flow C only)
  const [sellingPrice2, setSellingPrice2] = useState(0);
  const [mortgageBalance2, setMortgageBalance2] = useState(0);
  const [currentRate2, setCurrentRate2] = useState(0);
  const [yearsLeft2, setYearsLeft2] = useState(0);
  const [ercAmount2, setErcAmount2] = useState(0);

  // Derived
  const isFirstTimeBuyer = buyerFlow === "ftb";
  const isBtl = buyerFlow === "btl";
  const isSelling = buyerFlow === "selling";
  // "mover" engine type covers the selling flow; BTL uses "additional" (ADS applies)
  const isMover = isSelling;
  const adsApplies = isBtl;
  const buyerType = toBuyerType(buyerFlow);
  // Whether to show a second property block (selling flow only, user-toggled)
  const [showSecondProperty, setShowSecondProperty] = useState(false);

  const sellingFees1 = calcSellingFees(sellingPrice1);
  const equity1 = isSelling ? calcNetEquity(sellingPrice1, mortgageBalance1, ercAmount1) : 0;
  const sellingFees2 = calcSellingFees(sellingPrice2);
  const equity2 = isSelling && showSecondProperty ? calcNetEquity(sellingPrice2, mortgageBalance2, ercAmount2) : 0;
  const totalEquity = equity1 + equity2;

  const totalEstimatedSalePrice = (isSelling ? sellingPrice1 : 0) + (isSelling && showSecondProperty ? sellingPrice2 : 0);
  const totalMortgageRemaining = (isSelling ? mortgageBalance1 : 0) + (isSelling && showSecondProperty ? mortgageBalance2 : 0);
  const totalSellingCosts = (isSelling ? sellingFees1 : 0) + (isSelling && showSecondProperty ? sellingFees2 : 0);
  const totalErcAmount = (isSelling ? ercAmount1 : 0) + (isSelling && showSecondProperty ? ercAmount2 : 0);

  const availableCash = isSelling ? deposit + totalEquity : deposit;

  const currentMonthlyPayment1 = useMemo(() => {
    if (mortgageBalance1 > 0 && currentRate1 > 0 && yearsLeft1 > 0) {
      return calculateMonthlyPayment(mortgageBalance1, currentRate1, yearsLeft1);
    }
    return 0;
  }, [mortgageBalance1, currentRate1, yearsLeft1]);

  // Explore overrides
  const [exploreDepositPct, setExploreDepositPct] = useState<number | null>(null);
  const [exploreRate, setExploreRate] = useState<number | null>(null);
  const [exploreTerm, setExploreTerm] = useState<number | null>(null);
  // Simulator-only overbid override (null = use region default `overbidPercent`).
  // Kept separate so the simulator never mutates the DECISION/RESULTS hero numbers.
  const [exploreOverbidPct, setExploreOverbidPct] = useState<number | null>(null);
  const [exploreHomeReport, setExploreHomeReport] = useState<number | null>(null);
  // True when the SIMULATOR was seeded from a DECISION YES verdict — drives
  // the "Starting from your affordable scenario" badge + reset link.
  const [simulatorSeededFromDecision, setSimulatorSeededFromDecision] = useState(false);
  const [overbidPercent, setOverbidPercent] = useState(selectedRegion.overbidPct);
  const [targetMonthly, setTargetMonthly] = useState<number>(0);
  const [solveFeedback, setSolveFeedback] = useState<string | null>(null);
  // CHECK HOUSE dual entry
  const [checkEntryMode, setCheckEntryMode] = useState<"hr" | "offersOver">("hr");
  const [offersOverValue, setOffersOverValue] = useState<number>(0);

  const totalIncome = salary1 + (applicants === 2 ? salary2 : 0);
  const monthlyTakeHome = useMemo(() => {
    const net1 = calculateMonthlyTakeHome(salary1);
    const net2 = applicants === 2 ? calculateMonthlyTakeHome(salary2) : 0;
    return net1 + net2;
  }, [salary1, salary2, applicants]);

  const comfortLabel = comfortPct <= 18 ? "Conservative" : comfortPct <= 24 ? "Balanced" : "Stretch";

  const steps: readonly string[] = isSelling ? SELLING_STEPS : BASE_STEPS;

  function getStepName(idx: number): StepName | null {
    return (steps[idx] as StepName) ?? null;
  }

  // ── Engine input ──
  const engineInput = useMemo(() => ({
    applicants,
    income1: salary1,
    income2: salary2,
    savings: deposit,
    overbidPct: selectedRegion.overbidPct / 100,
    interestRate: DEFAULT_RATE,
    mortgageTermYears: DEFAULT_TERM,
    buyerType,
    depositPct: 0.05,
    legalFees: DEFAULT_LEGAL_FEES,
    estimatedSalePrice: isMover ? totalEstimatedSalePrice : 0,
    mortgageRemaining: isMover ? totalMortgageRemaining : 0,
    sellingCosts: isMover ? totalSellingCosts : 0,
    ercAmount: isMover ? totalErcAmount : 0,
  }), [applicants, salary1, salary2, deposit, selectedRegion.overbidPct, buyerType, isMover, totalEstimatedSalePrice, totalMortgageRemaining, totalSellingCosts, totalErcAmount]);

  // ── Main result ──
  const result = useMemo(() => {
    return runAffordability({
      ...engineInput,
      monthlyCommitments: totalCommitments,
      comfortPct: comfortPct / 100,
    });
  }, [engineInput, totalCommitments, comfortPct]);

  // ── Explore result ──
  const explore = useMemo((): ExploreResult => {
    const practicalMaxHr = getPurchasePower(result, totalCommitments).maxHomeReport;
    const hr = exploreHomeReport ?? Math.round(practicalMaxHr || result.final.maxHomeReportValue || result.final.homeReportValue);
    const depPct = exploreDepositPct ?? (hr > 0 ? Math.min(50, Math.max(5, Math.round((availableCash / hr) * 100))) : 5);
    return runExplore({
      homeReport: hr,
      depositPct: depPct,
      overbidPct: exploreOverbidPct ?? overbidPercent,
      rate: exploreRate ?? DEFAULT_RATE,
      term: exploreTerm ?? DEFAULT_TERM,
      savings: availableCash,
      buyerType,
      legalFees: DEFAULT_LEGAL_FEES,
    });
  }, [exploreHomeReport, exploreDepositPct, exploreOverbidPct, exploreRate, exploreTerm, overbidPercent, availableCash, buyerType, result, totalCommitments]);



  const goNext = () => {
    const currentStepName = getStepName(step);
    if (currentStepName === "RESULTS" || currentStepName === "DECISION") {
      // Only initialise explore defaults on first visit
      const practicalMaxHr = getPurchasePower(result, totalCommitments).maxHomeReport;
      if (exploreHomeReport === null) setExploreHomeReport(Math.round(practicalMaxHr || result.final.maxHomeReportValue || result.final.homeReportValue));
      if (exploreDepositPct === null) setExploreDepositPct(Math.round(result.final.depositPct));
      if (exploreRate === null) setExploreRate(DEFAULT_RATE);
      if (exploreTerm === null) setExploreTerm(DEFAULT_TERM);
    }
    const newStep = Math.min(step + 1, steps.length - 1);
    setStep(newStep);
    setHighestStep((prev) => Math.max(prev, newStep));
  };
  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  // Jump to the NEXT STEPS page and open the broker / DIP lead form.
  // Used by every "Get a Decision in Principle" CTA across RESULTS, DECISION
  // and SIMULATOR — broker validation is the conversion-critical action.
  const jumpToBroker = () => {
    const nextStepsIdx = steps.indexOf("NEXT STEPS");
    if (nextStepsIdx >= 0) {
      setHighestStep((h) => Math.max(h, nextStepsIdx));
      setStep(nextStepsIdx);
    }
    setShowBrokerForm(true);
    setTimeout(() => {
      document.getElementById("broker-cta")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
  };

  // Jump to the SIMULATOR ("Improve this plan") page for users who want
  // to tweak deposit/overbid/rate/term before talking to a broker.
  // Optional seed: inherit an affordable scenario from the DECISION page so the
  // user never lands on an invalid "Current plan".
  const jumpToSimulator = (seed?: { overbidPct?: number; depositPct?: number; homeReport?: number }) => {
    if (seed) {
      if (typeof seed.overbidPct === "number") setExploreOverbidPct(Math.round(seed.overbidPct * 2) / 2);
      if (typeof seed.depositPct === "number") setExploreDepositPct(Math.round(seed.depositPct * 2) / 2);
      if (typeof seed.homeReport === "number" && seed.homeReport > 0) setExploreHomeReport(Math.round(seed.homeReport));
      setSimulatorSeededFromDecision(true);
    }
    const simulatorIdx = steps.indexOf("SIMULATOR");
    if (simulatorIdx >= 0) {
      setHighestStep((h) => Math.max(h, simulatorIdx));
      setStep(simulatorIdx);
    }
  };

  const handleConsent = () => {
    setConsentGiven(true);
    try { sessionStorage.setItem("ayehome_consent", "1"); } catch {}
    setStep(0);
    setHighestStep(0);
  };

  useEffect(() => {
    if (consentGiven && step === -1) setStep(0);
  }, []);

  // ── Persist & hydrate calculator state across auth round-trip / refreshes ──
  // Active session = last activity within TTL (45 min) OR mid auth round-trip.
  // Mobile browsers can keep sessionStorage alive across long absences via tab
  // restore, so `tabAlive` alone is NOT enough — must also be within TTL.
  const STATE_KEY = "ayehome:calc-state:v5";
  const TAB_KEY = "ayehome:calc-active";
  const RESTORE_WINDOW_MS = 30 * 60 * 1000;          // silently restore within 30 min
  const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;         // wipe after 7 days
  const INACTIVITY_RESET_MS = 30 * 60 * 1000;        // ≥30 min away → reset to front screen
  const [hydrated, setHydrated] = useState(false);

  const clearPersistedState = () => {
    try { localStorage.removeItem(STATE_KEY); } catch {}
    try { localStorage.removeItem("ayehome:calc-state:v1"); } catch {}
    try { localStorage.removeItem("ayehome:calc-state:v2"); } catch {}
    try { localStorage.removeItem("ayehome:calc-state:v3"); } catch {}
    try { localStorage.removeItem("ayehome:calc-state:v4"); } catch {}
    try { sessionStorage.removeItem(TAB_KEY); } catch {}
    try { localStorage.removeItem("ayehome:pending-save"); } catch {}
  };

  useEffect(() => {
    try {
      // Clean up any stale v1 record from older builds.
      try { localStorage.removeItem("ayehome:calc-state:v1"); } catch {}
      try { localStorage.removeItem("ayehome:calc-state:v2"); } catch {}
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        let pendingSave = false;
        try { pendingSave = localStorage.getItem("ayehome:pending-save") === "1"; } catch {}
        const age = typeof s.savedAt === "number" ? Date.now() - s.savedAt : Infinity;
        const expired = age >= EXPIRY_MS;
        const fresh = pendingSave || age < RESTORE_WINDOW_MS;

        if (expired) {
          clearPersistedState();
        } else if (fresh) {
          if (s.buyerFlow) {
            const legacy = s.buyerFlow as string;
            const coerced: BuyerFlow =
              legacy === "no-sale" ? "btl" :
              legacy === "selling-two" ? "selling" :
              (["ftb","selling","btl"].includes(legacy) ? (legacy as BuyerFlow) : "ftb");
            setBuyerFlow(coerced);
          }
          if (typeof s.showSecondProperty === "boolean") setShowSecondProperty(s.showSecondProperty);
          if (s.checkEntryMode === "hr" || s.checkEntryMode === "offersOver") setCheckEntryMode(s.checkEntryMode);
          if (typeof s.offersOverValue === "number") setOffersOverValue(s.offersOverValue);
          if (s.applicants) setApplicants(s.applicants);
          if (typeof s.salary1 === "number") setSalary1(s.salary1);
          if (typeof s.salary2 === "number") setSalary2(s.salary2);
          if (typeof s.deposit === "number") setDeposit(s.deposit);
          if (s.comfortLevel) setComfortLevel(s.comfortLevel);
          if (typeof s.creditCardBalance === "number") setCreditCardBalance(s.creditCardBalance);
          if (typeof s.loanMonthlyPayments === "number") setLoanMonthlyPayments(s.loanMonthlyPayments);
          if (typeof s.sellingPrice1 === "number") setSellingPrice1(s.sellingPrice1);
          if (typeof s.mortgageBalance1 === "number") setMortgageBalance1(s.mortgageBalance1);
          if (typeof s.currentRate1 === "number") setCurrentRate1(s.currentRate1);
          if (typeof s.yearsLeft1 === "number") setYearsLeft1(s.yearsLeft1);
          if (typeof s.ercAmount1 === "number") setErcAmount1(s.ercAmount1);
          if (typeof s.sellingPrice2 === "number") setSellingPrice2(s.sellingPrice2);
          if (typeof s.mortgageBalance2 === "number") setMortgageBalance2(s.mortgageBalance2);
          if (typeof s.currentRate2 === "number") setCurrentRate2(s.currentRate2);
          if (typeof s.yearsLeft2 === "number") setYearsLeft2(s.yearsLeft2);
          if (typeof s.ercAmount2 === "number") setErcAmount2(s.ercAmount2);
          if (s.regionKey) setRegionKey(s.regionKey);
          if (typeof s.exploreDepositPct === "number") setExploreDepositPct(s.exploreDepositPct);
          if (typeof s.exploreRate === "number") setExploreRate(s.exploreRate);
          if (typeof s.exploreTerm === "number") setExploreTerm(s.exploreTerm);
          if (typeof s.exploreHomeReport === "number") setExploreHomeReport(s.exploreHomeReport);
          if (typeof s.exploreOverbidPct === "number") setExploreOverbidPct(s.exploreOverbidPct);
          if (typeof s.simulatorSeededFromDecision === "boolean") setSimulatorSeededFromDecision(s.simulatorSeededFromDecision);
          if (typeof s.overbidPercent === "number") setOverbidPercent(s.overbidPercent);
          if (typeof s.step === "number" && s.step >= 0) {
            setStep(s.step);
            setHighestStep(Math.max(s.step, s.highestStep ?? 0));
          }
          try { sessionStorage.setItem(TAB_KEY, "1"); } catch {}

          // No welcome-back toast — within restore window we just silently restore.
        } else {
          // Away ≥30 min → reset to the front screen with a clean slate.
          clearPersistedState();
        }
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const snapshot = () => {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({
          buyerFlow, applicants, salary1, salary2, deposit, comfortLevel,
          creditCardBalance, loanMonthlyPayments,
          sellingPrice1, mortgageBalance1, currentRate1, yearsLeft1, ercAmount1,
          sellingPrice2, mortgageBalance2, currentRate2, yearsLeft2, ercAmount2,
          showSecondProperty, checkEntryMode, offersOverValue,
          regionKey, exploreDepositPct, exploreRate, exploreTerm, exploreHomeReport,
          exploreOverbidPct, simulatorSeededFromDecision,
          overbidPercent, step, highestStep,
          savedAt: Date.now(),
        }));
        sessionStorage.setItem(TAB_KEY, "1");
      } catch {}
    };
    snapshot();
    // Synchronous save on tab hide / unload — guarantees the latest keystroke
    // lands before React unmounts on a route change like /quotes.
    const LAST_ACTIVE_KEY = "ayehome:last-active";
    const stampActive = () => { try { sessionStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())); } catch {} };
    stampActive();
    const onHide = () => { snapshot(); stampActive(); };
    const onVis = () => {
      if (document.visibilityState === "hidden") { snapshot(); stampActive(); return; }
      // Returning to tab → if away ≥30 min, clear state and reload front screen.
      try {
        const last = Number(sessionStorage.getItem(LAST_ACTIVE_KEY) || "0");
        if (last && Date.now() - last >= INACTIVITY_RESET_MS) {
          clearPersistedState();
          window.location.reload();
          return;
        }
      } catch {}
      stampActive();
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", onHide);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [hydrated, buyerFlow, applicants, salary1, salary2, deposit, comfortLevel,
      creditCardBalance, loanMonthlyPayments, sellingPrice1, mortgageBalance1,
      currentRate1, yearsLeft1, ercAmount1, sellingPrice2, mortgageBalance2, currentRate2,
      yearsLeft2, ercAmount2, showSecondProperty, checkEntryMode, offersOverValue,
      regionKey, exploreDepositPct, exploreRate, exploreTerm,
      exploreHomeReport, exploreOverbidPct, simulatorSeededFromDecision,
      overbidPercent, step, highestStep]);

  // ── Deep-link: /?broker=1 jumps to NEXT STEPS and scrolls to the broker form ──
  useEffect(() => {
    if (!hydrated) return;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("broker") === "1") {
        const nextStepsIdx = steps.indexOf("NEXT STEPS");
        if (nextStepsIdx >= 0) {
          setStep(nextStepsIdx);
          setHighestStep((h) => Math.max(h, nextStepsIdx));
        }
        window.history.replaceState({}, "", window.location.pathname);
        setTimeout(() => {
          document.getElementById("broker-cta")?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 300);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);


  // ── Reset flow-specific data when buyer type changes ──
  // Keeps generic fields (income, region, applicants, debt, comfort) but clears
  // current-home + Adjust overrides so the new flow starts clean.
  const prevBuyerFlowRef = useRef<BuyerFlow | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    // First run after hydration: adopt the restored buyerFlow as baseline,
    // so a hydrated "selling"/"btl" doesn't look like a switch away from initial "ftb".
    if (prevBuyerFlowRef.current === null) {
      prevBuyerFlowRef.current = buyerFlow;
      return;
    }
    if (prevBuyerFlowRef.current !== buyerFlow) {
      setSellingPrice1(0); setMortgageBalance1(0); setCurrentRate1(0); setYearsLeft1(0);
      setSellingPrice2(0); setMortgageBalance2(0); setCurrentRate2(0); setYearsLeft2(0);
      setExploreHomeReport(null);
      setExploreDepositPct(null);
      setExploreRate(null);
      setExploreTerm(null);
    }
    prevBuyerFlowRef.current = buyerFlow;
  }, [buyerFlow, hydrated]);

  // Full reset — used by "Start over" button on Snapshot
  const handleStartOver = () => {
    if (!window.confirm("This will clear all your entries and start fresh. Continue?")) return;
    clearPersistedState();
    setBuyerFlow("ftb");
    setShowSecondProperty(false);
    setApplicants(1);
    setSalary1(0);
    setSalary2(0);
    setDeposit(0);
    setComfortLevel("balanced");
    setCreditCardBalance(0);
    setLoanMonthlyPayments(0);
    setSellingPrice1(0); setMortgageBalance1(0); setCurrentRate1(0); setYearsLeft1(0);
    setSellingPrice2(0); setMortgageBalance2(0); setCurrentRate2(0); setYearsLeft2(0);
    setRegionKey("custom");
    setExploreHomeReport(null);
    setExploreDepositPct(null);
    setExploreRate(null);
    setExploreTerm(null);
    setExploreOverbidPct(null);
    setSimulatorSeededFromDecision(false);
    
    setOverbidPercent(getRegionByKey("custom").overbidPct);
    setResultsSaved(false);
    setLeadSubmitted(false);
    setStep(0);
    setHighestStep(0);
  };


  // Auto-save once after returning from auth
  useEffect(() => {
    if (!user || !hydrated || resultsSaved) return;
    let pending = false;
    try { pending = localStorage.getItem("ayehome:pending-save") === "1"; } catch {}
    if (!pending) return;
    try { localStorage.removeItem("ayehome:pending-save"); } catch {}
    (async () => {
      const { success, error } = await saveQuote({
        buyerType: isFirstTimeBuyer ? 'first-time' : 'homeowner',
        applicants,
        salary1,
        salary2: applicants === 2 ? salary2 : 0,
        deposit: availableCash,
        comfortLevel: comfortLabel,
        maxProperty: explore.homeReport,
        monthlyPayment: Math.round(explore.monthlyPayment),
        lbtt: explore.lbtt,
        monthlyTakeHome: monthlyTakeHome,
        cashBuffer: explore.cashRemaining,
      });
      if (success) {
        setResultsSaved(true);
        toast({ title: "Quote saved!", description: "View it in My Quotes." });
      } else if (error) {
        toast({ title: "Couldn't auto-save", description: error, variant: "destructive" });
      }
    })();
  }, [user, hydrated]);

  const progressPct = step >= 0 ? ((step + 1) / steps.length) * 100 : 0;
  const currentStepName = getStepName(step);

  return (
    <div className="min-h-screen bg-background">
      {/* Progress bar */}
      {step >= 0 && (
        <div className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-border">
          <div className="h-full bg-success transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
      )}

      {/* Navbar */}
      <header className="border-b border-border bg-card" style={{ marginTop: step >= 0 ? 3 : 0 }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Home className="h-6 w-6 text-primary" />
            <span className="font-heading font-bold text-lg text-foreground">AyeHome</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">Scottish moving · made simple</span>
            {user ? (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate("/quotes")}>
                  <BookOpen className="h-4 w-4 mr-1" /> My quotes
                </Button>
                <Button variant="ghost" size="sm" onClick={signOut}>
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
                <LogIn className="h-4 w-4 mr-1" /> Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Landing / consent banner — benefit-led headline */}
      {step === -1 && !consentGiven && (
        <div className="max-w-2xl mx-auto px-3 sm:px-6 py-8 sm:py-16">
          <Card className="shadow-sm">
            <CardContent className="p-6 sm:p-10 text-center space-y-6">
              <Home className="h-12 w-12 text-primary mx-auto" />
              <div className="space-y-3">
                <h1 className="text-[1.75rem] sm:text-4xl font-heading font-bold text-foreground leading-tight">
                  Find out what you can really buy in Scotland
                </h1>
                <p className="text-foreground/80 text-base sm:text-lg max-w-md mx-auto">
                  Mortgage calculators tell you what a bank will lend. AyeHome tells you what that can actually buy — once Home Reports, overbids and buying costs are taken into account.
                </p>
              </div>
              <div className="space-y-3">
                <Button onClick={handleConsent} className="h-12 px-8 rounded-xl text-base w-full sm:w-auto">
                  Find my budget <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>

              <div className="pt-2 border-t border-border/60 text-xs text-foreground/70 flex flex-col sm:flex-row gap-2 sm:gap-4 justify-center items-center">
                <span>Built on Scottish lending rules + live LBTT</span>
                <span className="hidden sm:inline">·</span>
                <span>Real broker criteria</span>
                <span className="hidden sm:inline">·</span>
                <span>No credit-score impact</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}


      {/* Step indicator */}
      {step >= 0 && (
        <div className="overflow-x-auto no-scrollbar">
          <div className="flex items-center justify-center gap-1.5 sm:gap-3 pt-6 pb-2 px-4 min-w-max mx-auto">
            {steps.map((label, i) => {
              const display = STEP_LABELS[label as StepName] ?? label;
              return (
              <button
                key={label}
                type="button"
                disabled={i > highestStep}
                onClick={() => {
                  if (i <= highestStep) {
                    if ((getStepName(i) === "SIMULATOR" || getStepName(i) === "DECISION") && exploreHomeReport === null) {
                      setExploreHomeReport(Math.round(getPurchasePower(result, totalCommitments).maxHomeReport || result.final.maxHomeReportValue || result.final.homeReportValue));
                      setExploreDepositPct(Math.round(result.final.depositPct));
                      setExploreRate(DEFAULT_RATE);
                      setExploreTerm(DEFAULT_TERM);
                    }
                    setStep(i);
                  }
                }}
                className={`flex flex-col items-center gap-1 flex-shrink-0 ${i <= highestStep ? "cursor-pointer" : "cursor-default"}`}
              >
                <span className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-colors ${
                  i === step ? "bg-foreground" : i <= highestStep ? "bg-primary" : "bg-border"
                }`} />
                <span className={`text-[8px] sm:text-[10px] uppercase tracking-wider font-medium hidden sm:block max-w-[80px] truncate ${
                  i === step ? "text-foreground font-bold" : i <= highestStep ? "text-primary" : "text-muted-foreground"
                }`}>{display}</span>
                <span className={`text-[8px] uppercase tracking-wider font-medium sm:hidden max-w-[64px] truncate ${
                  i === step ? "text-foreground font-bold" : "hidden"
                }`}>{display}</span>
              </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Content */}
      {step >= 0 && (
      <div className="min-[1200px]:flex min-[1200px]:justify-center min-[1200px]:gap-6 min-[1200px]:px-6">
        <SideRails
          side="left"
          visible={currentStepName === "NEXT STEPS"}
          maxProperty={Math.round(explore.offerPrice)}
          monthlyPayment={Math.round(explore.monthlyPayment)}
          cashRemaining={Math.round(explore.cashRemaining)}
          availableCash={availableCash}
          region={selectedRegion}
          buyerType={buyerType}
          currentDepositPct={exploreDepositPct ?? 5}
          currentRate={exploreRate ?? DEFAULT_RATE}
          currentTerm={exploreTerm ?? DEFAULT_TERM}
          overbidPct={overbidPercent}
          zone={classifyLifestyle({ monthlyPayment: explore.monthlyPayment, monthlyCommitments: totalCommitments, monthlyTakeHome })}
          onSpeakToBroker={() => {
            setShowBrokerForm(true);
            setTimeout(() => document.getElementById("broker-cta")?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
          }}
        />

        <div className="max-w-2xl mx-auto min-[1200px]:mx-0 w-full px-3 sm:px-6 py-4 sm:py-6">
        <Card className="shadow-sm">
          <CardContent className="p-4 sm:p-6 md:p-8">

            {/* STEP: WHO'S BUYING */}
            {currentStepName === "WHO'S BUYING" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-heading font-bold text-foreground">Who's buying?</h2>
                </div>

                {/* Q1: applicants */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">How many people are buying?</Label>
                  <div className="flex gap-3">
                    {([1, 2] as const).map((n) => (
                      <button key={n}
                        onClick={() => { setApplicants(n); if (n === 1) setSalary2(0); }}
                        className={`flex-1 py-3 rounded-xl border-2 font-medium transition-all ${
                          applicants === n ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:border-muted-foreground/30"
                        }`}>{n === 1 ? "Just me" : "Two of us"}</button>
                    ))}
                  </div>
                </div>

                {/* Q2: situation */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-foreground">What best describes your situation?</Label>
                  {(["ftb", "selling", "btl"] as BuyerFlow[]).map((flow) => (
                    <SelectionCard
                      key={flow}
                      selected={buyerFlow === flow}
                      onClick={() => { setBuyerFlow(flow); }}
                      icon={FLOW_LABELS[flow].icon}
                      title={FLOW_LABELS[flow].title}
                      description={FLOW_LABELS[flow].desc}
                    />
                  ))}
                </div>



                {/* Regional overbid selector */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <Label className="text-sm font-medium text-foreground">Where are you looking?</Label>
                  </div>
                  <select
                    value={regionKey}
                    onChange={(e) => {
                      setRegionKey(e.target.value);
                      const region = getRegionByKey(e.target.value);
                      setOverbidPercent(region.overbidPct);
                      setExploreOverbidPct(null);
                    }}
                    className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors">
                    {SCOTTISH_REGIONS.map((r) => (
                      <option key={r.key} value={r.key}>{r.label} (+{r.overbidPct}%)</option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">~{selectedRegion.overbidPct}% typical overbid included</p>
                </div>

                <NavButton onClick={goNext}>Continue</NavButton>
              </div>
            )}

            {/* STEP: CURRENT PROPERTY — Selling & buying only */}
            {currentStepName === "CURRENT PROPERTY" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-heading font-bold text-foreground">Your current property</h2>
                  <p className="text-sm text-muted-foreground mt-1">Tell us what you're selling so we can work out the equity you'll have for your next home.</p>
                </div>

                <PropertySaleBlock
                  label={showSecondProperty ? "Property 1" : "Property"}
                  sellingPrice={sellingPrice1} onSellingPriceChange={setSellingPrice1}
                  mortgageBalance={mortgageBalance1} onMortgageBalanceChange={setMortgageBalance1}
                  currentRate={currentRate1} onCurrentRateChange={setCurrentRate1}
                  yearsLeft={yearsLeft1} onYearsLeftChange={setYearsLeft1}
                  ercAmount={ercAmount1} onErcAmountChange={setErcAmount1}
                  equity={equity1} sellingFees={sellingFees1}
                  currentMonthlyPayment={currentMonthlyPayment1}
                />

                {showSecondProperty && (
                  <div className="space-y-3">
                    <PropertySaleBlock
                      label="Property 2"
                      sellingPrice={sellingPrice2} onSellingPriceChange={setSellingPrice2}
                      mortgageBalance={mortgageBalance2} onMortgageBalanceChange={setMortgageBalance2}
                      currentRate={currentRate2} onCurrentRateChange={setCurrentRate2}
                      yearsLeft={yearsLeft2} onYearsLeftChange={setYearsLeft2}
                      ercAmount={ercAmount2} onErcAmountChange={setErcAmount2}
                      equity={equity2} sellingFees={sellingFees2}
                      currentMonthlyPayment={mortgageBalance2 > 0 && currentRate2 > 0 && yearsLeft2 > 0 ? calculateMonthlyPayment(mortgageBalance2, currentRate2, yearsLeft2) : 0}
                    />
                    <button
                      onClick={() => { setShowSecondProperty(false); setSellingPrice2(0); setMortgageBalance2(0); setCurrentRate2(0); setYearsLeft2(0); setErcAmount2(0); }}
                      className="text-xs text-muted-foreground hover:text-destructive underline"
                    >Remove second property</button>
                  </div>
                )}

                {!showSecondProperty && (
                  <button
                    onClick={() => setShowSecondProperty(true)}
                    className="w-full rounded-xl border-2 border-dashed border-border hover:border-primary text-sm font-medium text-muted-foreground hover:text-primary py-3 transition-colors"
                  >+ Add another property</button>
                )}

                {totalEstimatedSalePrice > 0 && (
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Estimated equity available</p>
                    <p className="text-2xl font-heading font-bold text-foreground mt-1 tabular-nums">{formatCurrency(totalEquity)}</p>
                    <p className="text-[11px] text-muted-foreground mt-1">After selling costs. We'll add this to your savings on the next page.</p>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <BackButton onClick={goBack} />
                  <NavButton onClick={goNext} disabled={sellingPrice1 === 0}>Continue</NavButton>
                </div>
              </div>
            )}

            {/* STEP: INCOME — salaries only */}
            {currentStepName === "INCOME" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-heading font-bold text-foreground">What is your household income?</h2>
                  <p className="text-sm text-muted-foreground mt-1">This helps estimate the maximum mortgage lenders may offer.</p>
                </div>

                <CurrencyInput id="salary1"
                  label={applicants === 2 ? "Applicant 1 income" : "Annual income"}
                  value={salary1} onChange={setSalary1} placeholder="" />

                {applicants === 2 && (
                  <CurrencyInput id="salary2" label="Applicant 2 income"
                    value={salary2} onChange={setSalary2} placeholder="" />
                )}

                {totalIncome > 0 && (
                  <div className="border-t border-border pt-4 flex justify-between text-sm">
                    <span className="font-semibold text-foreground">Estimated take-home pay</span>
                    <span className="font-heading font-bold text-foreground">{formatCurrency(monthlyTakeHome)}/mo</span>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <BackButton onClick={goBack} />
                  <NavButton onClick={goNext} disabled={totalIncome === 0}>Continue</NavButton>
                </div>
              </div>
            )}

            {/* STEP: CASH — savings (+ equity summary for sellers) */}
            {currentStepName === "CASH" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-heading font-bold text-foreground">How much cash do you have available?</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Include savings, Lifetime ISA funds, gifted deposits, and money set aside for buying.
                  </p>
                </div>

                <CurrencyInput id="deposit"
                  label={isSelling ? "Cash savings (on top of equity)" : "Savings available"}
                  value={deposit} onChange={setDeposit}
                  placeholder={isFirstTimeBuyer ? "15000" : "5000"} />

                {(availableCash > 0) && (
                  <div className="border-t border-border pt-4 space-y-1 text-sm">
                    {isSelling && totalEquity > 0 && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Net equity from sale</span>
                          <span className="font-medium text-foreground">{formatCurrency(totalEquity)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">+ Savings</span>
                          <span className="font-medium text-foreground">{formatCurrency(deposit)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between border-t border-border pt-2">
                      <span className="font-semibold text-foreground">Available buying cash</span>
                      <span className="font-heading font-bold text-foreground">{formatCurrency(availableCash)}</span>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <BackButton onClick={goBack} />
                  <NavButton onClick={goNext} disabled={availableCash === 0}>See my buying power</NavButton>
                </div>
              </div>
            )}





            {/* STEP: COMMITMENTS */}
            {currentStepName === "COMMITMENTS" && (
              <div className="space-y-6">
                <h2 className="text-2xl font-heading font-bold text-foreground">Existing commitments</h2>

                <CurrencyInput id="creditCardBalance" label="Credit card balance"
                  value={creditCardBalance} onChange={setCreditCardBalance} placeholder="0" />
                {creditCardCommitment > 0 && (
                  <p className="text-sm text-muted-foreground -mt-2">Credit cards → <span className="font-medium text-foreground">{formatCurrency(creditCardCommitment)}/mo</span></p>
                )}

                <CurrencyInput id="loanPayments" label="Loans / car finance monthly payments"
                  value={loanMonthlyPayments} onChange={setLoanMonthlyPayments} placeholder="0" />
                {loanMonthlyPayments > 0 && (
                  <p className="text-sm text-muted-foreground -mt-2">Loans → <span className="font-medium text-foreground">{formatCurrency(loanMonthlyPayments)}/mo</span></p>
                )}

                {totalCommitments > 0 && (
                  <div className="border-t border-border pt-3 flex justify-between text-sm">
                    <span className="font-semibold text-foreground">TOTAL</span>
                    <span className="font-heading font-bold text-foreground">{formatCurrency(totalCommitments)}/mo</span>
                  </div>
                )}

                <div className="flex gap-3">
                  <BackButton onClick={goBack} />
                  <NavButton onClick={goNext}>Continue</NavButton>
                </div>
              </div>
            )}

            {/* STEP: RESULTS — split-truth view (Borrowing vs Practical) */}
            {currentStepName === "RESULTS" && (() => {
              const power = getPurchasePower(result, totalCommitments);
              const borrowing = getBorrowingCapacity(result);
              const simulatorIdx = STEPS.indexOf("SIMULATOR");
              const jumpToSimulator = () => {
                setHighestStep((h) => Math.max(h, simulatorIdx));
                setStep(simulatorIdx);
              };
              const roundK = (n: number) => Math.round(n / 1000) * 1000;
              // Hero numbers at typical overbid — this is what a Scottish buyer can actually win today.
              const heroHr = roundK(power.maxHomeReport);
              const heroOffer = Math.round(result.maxOffer.offerPrice);
              const heroMonthly = Math.round(result.maxOffer.monthlyPayment);
              const heroCashNeeded = Math.round(result.maxOffer.totalCashNeeded);
              const roundK5 = (n: number) => Math.round(n / 5000) * 5000;
              const hrLow = roundK5(heroHr * 0.94);
              const hrHigh = roundK5(heroHr * 1.04);
              const hrMid = roundK5((hrLow + hrHigh) / 2);
              const applyOverbid = (v: number) => roundK5(v * (1 + overbidPercent / 100));
              const offerLow = applyOverbid(hrLow);
              const offerMid = applyOverbid(hrMid);
              const offerHigh = applyOverbid(hrHigh);
              const depositAtMax = Math.round(result.maxOffer.depositCash);
              const overbidAtMax = Math.round(result.maxOffer.overbidCash);
              const buyingCostsAtMax = Math.round(result.maxOffer.lbtt + result.maxOffer.ads + result.maxOffer.fees);
              const remainingAtMax = Math.round(result.maxOffer.cashRemaining);
              const fmtK = (n: number) => "£" + Math.round(n / 1000) + "k";



              return (
                <div className="space-y-8" data-mode="results">
                  {/* Adviser eyebrow */}
                  <div className="text-center">
                    <p className="text-sm sm:text-base font-heading font-semibold text-foreground">Here's where we'd start looking</p>
                  </div>


                  {/* HERO — two ranges as the dominant visual, connected by a directional flow */}
                  <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
                    {/* Tier 1 — Search for */}
                    <div className="px-6 sm:px-10 pt-8 sm:pt-10 pb-6 text-center">
                      <div className="inline-flex items-center gap-2 text-foreground">
                        <Home className="h-4 w-4" />
                        <p className="text-sm sm:text-base font-heading font-semibold">Search for · Home Reports</p>
                      </div>

                      <div className="mt-4 flex items-baseline justify-center gap-3 sm:gap-5 font-heading font-bold text-foreground tabular-nums">
                        <span className="text-3xl sm:text-5xl">{fmtK(hrLow)}</span>
                        <span className="text-xl sm:text-2xl text-muted-foreground/60 font-normal">—</span>
                        <span className="text-3xl sm:text-5xl">{fmtK(hrHigh)}</span>
                      </div>
                    </div>

                    {/* Connector — subtle directional flow */}
                    <div className="relative flex justify-center" aria-hidden="true">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                      <div className="relative bg-card px-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                          <ArrowRight className="h-4 w-4 rotate-90" />
                        </div>
                      </div>
                    </div>

                    {/* Tier 2 — Expect to offer */}
                    <div className="px-6 sm:px-10 pt-6 pb-8 sm:pb-10 text-center bg-primary/[0.04]">
                      <div className="inline-flex items-center gap-2 text-foreground">
                        <TrendingUp className="h-4 w-4" />
                        <p className="text-sm sm:text-base font-heading font-semibold">Expect to offer</p>
                      </div>

                      <div className="mt-4 flex items-baseline justify-center gap-3 sm:gap-5 font-heading font-bold text-primary tabular-nums">
                        <span className="text-3xl sm:text-5xl">{fmtK(offerLow)}</span>
                        <span className="text-xl sm:text-2xl text-primary/40 font-normal">—</span>
                        <span className="text-3xl sm:text-5xl">{fmtK(offerHigh)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Adviser context — kept, but demoted below the two ranges */}
                  <div className="max-w-lg mx-auto text-center space-y-2">
                    <p className="text-sm text-foreground/80 leading-relaxed">
                      With your current budget we'd recommend viewing homes with Home Reports between {formatCurrency(hrLow)} and {formatCurrency(hrHigh)}.
                    </p>
                    <p className="text-sm text-foreground/80 leading-relaxed">
                      In today's {selectedRegion.label} market, buyers typically need to offer around {fmtK(offerLow)}–{fmtK(offerHigh)} to secure homes in this range.
                    </p>
                  </div>

                  {/* Primary CTA — the obvious next step */}
                  <div className="space-y-3">
                    <Button
                      className="w-full min-h-[3.5rem] rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold shadow-sm"
                      onClick={goNext}
                    >
                      Check a property
                      <ArrowRight className="h-5 w-5 ml-1" />
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">Seen a property you like? Check whether it fits your recommended budget before arranging a viewing.</p>
                  </div>


                  {/* Progressive disclosure — reassurance about Home Report values */}
                  <DisclosureSection
                    icon={<Info className="h-4 w-4" />}
                    title="Why we show Home Report values"
                    subtitle="A quick note on the Scottish market."
                  >


                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Don't worry if this feels unfamiliar. We'll use Home Report values throughout AyeHome because they're what Scottish lenders base your mortgage on.
                    </p>
                  </DisclosureSection>

                  <div className="flex gap-3 pt-2">
                    <BackButton onClick={goBack} />
                  </div>
                </div>
              );
            })()}



            {/* STEP: DECISION — single source of truth. ONE limit, ONE verdict. */}
            {currentStepName === "DECISION" && (() => {
              // The one number — everything on this page derives from it.
              const power = getPurchasePower(result, totalCommitments);
              const maxHR = power.maxHomeReport;

              const derivedHrFromOO = offersOverValue > 0 ? offersOverValue + 15000 : 0;
              const hrValue = exploreHomeReport ?? (checkEntryMode === "offersOver" && derivedHrFromOO ? derivedHrFromOO : 0);
              const userHasEnteredProperty = exploreHomeReport !== null || offersOverValue > 0;

              // All displayed numbers come from a single runExplore call,
              // so DECISION can never disagree with SCENARIO.
              // Flex the deposit upward (like the engine's maxOffer does) so the
              // mortgage stays within the income cap — otherwise the verdict can
              // say YES while the numbers below show infeasible.
              const userDepPct = exploreDepositPct ?? 5;
              const minDepPctForIncome = hrValue > 0
                ? Math.max(0, ((hrValue - result.incomeMortgageMax) / hrValue) * 100)
                : 0;
              const effectiveDepPct = Math.min(95, Math.max(userDepPct, minDepPctForIncome));

              const probeAt = (obPct: number) =>
                runExplore({
                  homeReport: hrValue,
                  depositPct: effectiveDepPct,
                  overbidPct: obPct,
                  rate: exploreRate ?? DEFAULT_RATE,
                  term: exploreTerm ?? DEFAULT_TERM,
                  savings: availableCash,
                  buyerType,
                });

              // Verdict numbers track the user's adjustments so the sliders on
              // this page recompute offer / monthly / cash live.
              const currentOverbid = exploreOverbidPct ?? overbidPercent;
              const dec = userHasEnteredProperty && hrValue > 0 ? probeAt(currentOverbid) : null;
              const decZero = userHasEnteredProperty && hrValue > 0 ? probeAt(0) : null;

              // Bisect the largest overbid % at which cash needed ≤ available cash.
              // (income cap is already absorbed by effectiveDepPct above.)
              const isFeasible = (r: ReturnType<typeof runExplore>) =>
                r.totalCashNeeded <= availableCash + 0.5;

              let feasibleOverbidPct: number | null = null;
              let feasibleDec: ReturnType<typeof runExplore> | null = null;
              if (userHasEnteredProperty && hrValue > 0 && decZero && isFeasible(decZero)) {
                let lo = 0;
                let hi = Math.max(currentOverbid, overbidPercent);
                for (let i = 0; i < 14; i++) {
                  const mid = (lo + hi) / 2;
                  if (isFeasible(probeAt(mid))) lo = mid; else hi = mid;
                }
                // Round down to nearest 0.5% for a clean target
                const rounded = Math.max(0, Math.floor(lo * 2) / 2);
                feasibleOverbidPct = rounded;
                feasibleDec = probeAt(rounded);
              }

              // Three-way verdict
              const fitsAtDefault = !!(dec && isFeasible(dec) && hrValue <= maxHR);
              const fitsWithLowerOverbid = !fitsAtDefault && feasibleDec !== null && feasibleOverbidPct !== null && feasibleOverbidPct < currentOverbid;
              const canBuy = fitsAtDefault;
              const gap = hrValue > maxHR ? hrValue - maxHR : 0;
              const gapAtZero = decZero ? Math.max(0, decZero.totalCashNeeded - availableCash) : 0;

              const limitWord =
                power.limitingFactor === "cash" ? "cash"
                : power.limitingFactor === "debt" ? "debt commitments"
                : "income";

              // Dev-only tripwire: DECISION's maxHR must equal what SCENARIO will show.
              if (process.env.NODE_ENV !== "production") {
                const scenarioMaxHR = Math.round(result.maxOffer.homeReportValue);
                if (maxHR !== scenarioMaxHR) {
                  console.error("[AyeHome] SSoT violation: DECISION maxHR", maxHR, "≠ SCENARIO maxHR", scenarioMaxHR);
                }
              }

              return (
                <div className="space-y-6" data-mode="decision">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-heading font-bold text-foreground">Can you buy this house?</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Enter a property's Home Report (or Offers Over price) for an instant yes / no.
                    </p>
                  </div>

                  {/* Property entry — first thing after the header */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 p-1 bg-muted rounded-xl">
                      <button
                        onClick={() => setCheckEntryMode("hr")}
                        className={`py-2.5 rounded-lg text-sm font-medium transition-colors ${checkEntryMode === "hr" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                      >Home Report value</button>
                      <button
                        onClick={() => setCheckEntryMode("offersOver")}
                        className={`py-2.5 rounded-lg text-sm font-medium transition-colors ${checkEntryMode === "offersOver" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}
                      >Offers Over price</button>
                    </div>

                    <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                      {checkEntryMode === "hr" ? (
                        <CurrencyInput
                          id="decision-home-report"
                          label="Home Report value"
                          value={exploreHomeReport ?? 0}
                          onChange={(v) => setExploreHomeReport(v > 0 ? v : null)}
                          placeholder=""
                        />
                      ) : (
                        <>
                          <CurrencyInput
                            id="decision-offers-over"
                            label="Offers Over price (from listing)"
                            value={offersOverValue}
                            onChange={(v) => { setOffersOverValue(v); setExploreHomeReport(v > 0 ? v + 15000 : null); }}
                            placeholder=""
                          />
                          {offersOverValue > 0 && (
                            <div className="bg-muted/50 rounded-lg p-3 text-center">
                              <p className="text-[11px] text-muted-foreground">Estimated Home Report</p>
                              <p className="text-xl font-heading font-bold text-foreground tabular-nums">{formatCurrency(offersOverValue + 15000)}</p>
                              <p className="text-[10px] text-muted-foreground mt-1">Most Scottish listings price ~£15k below the Home Report. Adjust above if you know the real Home Report.</p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {userHasEnteredProperty && dec && (() => {
                    const displayDec = fitsAtDefault ? dec : (fitsWithLowerOverbid && feasibleDec ? feasibleDec : dec);
                    const remaining = Math.round(displayDec.cashRemaining);
                    const totalCash = Math.round(displayDec.totalCashNeeded);
                    const offerPrice = Math.round(displayDec.homeReport + displayDec.overbidCash);
                    const lbttTotal = Math.round(displayDec.lbtt + displayDec.ads);
                    const feesTotal = Math.round(displayDec.fees);
                    const ltvPct = displayDec.homeReport > 0
                      ? Math.round((displayDec.mortgageAmount / displayDec.homeReport) * 100)
                      : 0;
                    const depPct = 100 - ltvPct;
                    const monthly = Math.round(displayDec.monthlyPayment);
                    const worksNow = remaining >= 0;
                    const tight = fitsAtDefault && remaining < 2000;

                    const status: "green" | "tight" | "amber" | "red" =
                      fitsAtDefault && !tight ? "green"
                      : fitsAtDefault && tight ? "tight"
                      : fitsWithLowerOverbid ? "amber"
                      : "red";

                    const statusChrome = {
                      green: { panel: "border-success/40 bg-success-light", accent: "text-success", pill: "Yes — Comfortable", dot: "🟢" },
                      tight: { panel: "border-highlight/50 bg-highlight/10", accent: "text-foreground", pill: "Yes — but tight", dot: "🟡" },
                      amber: { panel: "border-highlight/50 bg-highlight/10", accent: "text-foreground", pill: "Possible with a lower overbid", dot: "🟡" },
                      red:   { panel: "border-destructive/40 bg-destructive/5", accent: "text-destructive", pill: "Not currently affordable", dot: "🔴" },
                    }[status];

                    const statusTitle =
                      status === "green" ? "This home fits comfortably within your budget."
                      : status === "tight" ? "You can buy this — but it will be tight."
                      : status === "amber" ? `Possible with a ${feasibleOverbidPct}% overbid`
                      : `Approximately ${formatCurrency(Math.round(Math.max(gap, gapAtZero)))} short of what this purchase needs.`;

                    const statusBodyLines: string[] =
                      status === "green"
                        ? ["You have enough cash for the deposit, expected overbid and buying costs while keeping a healthy financial buffer."]
                        : status === "tight"
                          ? ["You could buy this property, but you'll have very little cash remaining after completion — worth thinking about your emergency buffer."]
                          : status === "amber"
                            ? [
                                `Typical overbid in ${selectedRegion.label} is ${overbidPercent}%.`,
                                `Offering ${feasibleOverbidPct}% keeps you within your cash limit.`,
                              ]
                            : ["Based on your current budget you're short of the cash this purchase needs. Adjust your assumptions below to explore what would work."];

                    // Continuity with the previous "Buying Power" page.
                    const ratio = maxHR > 0 ? hrValue / maxHR : 0;
                    const positionNote =
                      ratio <= 0.85 ? "This property sits well within your buying range."
                      : ratio <= 1.0 ? "This property is close to the upper end of your budget."
                      : "This property exceeds your current buying range.";

                    const maxMortgage = Math.max(power.mortgageAtMax, Math.round(displayDec.mortgageAmount));
                    const totalBuyingPower = availableCash + maxMortgage;

                    // Buying limit numbers — the same overbid assumption applied to maxHR.
                    const limitOffer = Math.round(maxHR * (1 + (currentOverbid / 100)));

                    const EquationRow = ({ label, hint, op, value, bold }: {
                      label: string; hint?: string; op?: "+" | "−" | "=" | null; value: number; bold?: boolean;
                    }) => (
                      <div className={`flex items-baseline gap-3 px-5 py-2.5 ${op === "=" ? "border-t border-border/70 bg-muted/30" : ""}`}>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${bold || op === "=" ? "font-semibold text-foreground" : "text-foreground"}`}>{label}</p>
                          {hint && <p className="text-[11px] text-muted-foreground mt-0.5">{hint}</p>}
                        </div>
                        <div className="w-5 text-right text-sm font-mono text-muted-foreground shrink-0">{op ?? ""}</div>
                        <div className={`tabular-nums whitespace-nowrap shrink-0 ${bold || op === "=" ? "text-lg font-heading font-bold text-foreground" : "text-base font-heading font-semibold text-foreground"}`}>
                          {formatCurrency(value)}
                        </div>
                      </div>
                    );

                    const SectionHeader = ({ n, title, icon, caption }: {
                      n: number; title: string; icon: React.ReactNode; caption?: string;
                    }) => (
                      <div className="px-5 pt-5 pb-3 flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0 font-heading font-bold text-sm tabular-nums">
                          {n}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {icon}
                            <h3 className="text-base sm:text-lg font-heading font-bold text-foreground">{title}</h3>
                          </div>
                          {caption && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{caption}</p>}
                        </div>
                      </div>
                    );

                    // A number tile for the hero card.
                    const HeroNumber = ({ label, value, emphasis, suffix, tone }: {
                      label: string; value: string; emphasis?: boolean; suffix?: string; tone?: "positive" | "negative";
                    }) => (
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground leading-tight">{label}</p>
                        <p className={`mt-1 font-heading font-bold tabular-nums leading-tight ${emphasis ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"} ${tone === "negative" ? "text-destructive" : tone === "positive" ? "text-success" : "text-foreground"}`}>
                          {value}{suffix && <span className="text-sm font-semibold text-muted-foreground ml-0.5">{suffix}</span>}
                        </p>
                      </div>
                    );

                    return (
                      <div className="space-y-5">
                        {/* 1. Decision hero — verdict-first */}
                        <section className={`rounded-2xl border-2 ${statusChrome.panel} p-5 sm:p-6 space-y-5`}>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-base leading-none">{statusChrome.dot}</span>
                              <p className={`text-xs uppercase tracking-[0.18em] font-bold ${statusChrome.accent}`}>{statusChrome.pill}</p>
                            </div>
                            <h3 className="mt-2 text-xl sm:text-2xl font-heading font-bold text-foreground leading-snug">{statusTitle}</h3>
                            <div className="mt-2 space-y-1">
                              {statusBodyLines.map((line, i) => (
                                <p key={i} className="text-sm text-foreground/80 leading-relaxed">{line}</p>
                              ))}
                            </div>
                          </div>
                        </section>

                        {/* 2. Where your money goes — full breakdown, always visible */}
                        <section className="rounded-2xl border border-border bg-card overflow-hidden">
                          <div className="px-5 pt-5 pb-3">
                            <div className="flex items-center gap-2">
                              <Receipt className="h-4 w-4 text-primary" />
                              <h3 className="text-base sm:text-lg font-heading font-bold text-foreground">Where your money goes</h3>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Every number that makes up this purchase.</p>
                          </div>
                          <div className="px-5 pb-5 space-y-5 text-sm">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.12em] text-foreground mb-2">Property & offer</p>
                              <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular-nums">
                                <span className="text-muted-foreground">Home Report</span>
                                <span className="font-semibold text-foreground text-right">{formatCurrency(Math.round(displayDec.homeReport))}</span>
                                <span className="text-muted-foreground">Expected overbid ({fmtPct(currentOverbid)}%)</span>
                                <span className="font-semibold text-foreground text-right">+ {formatCurrency(Math.round(displayDec.overbidCash))}</span>
                                <span className="font-semibold text-foreground">Likely offer</span>
                                <span className="font-heading font-bold text-foreground text-right">= {formatCurrency(offerPrice)}</span>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.12em] text-foreground mb-2">Mortgage & deposit</p>
                              <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular-nums">
                                <span className="text-muted-foreground">Mortgage from lender <span className="text-muted-foreground/80">({ltvPct}% of Home Report)</span></span>
                                <span className="font-semibold text-foreground text-right">{formatCurrency(Math.round(displayDec.mortgageAmount))}</span>
                                <span className="text-muted-foreground">Deposit <span className="text-muted-foreground/80">({fmtPct(depPct)}% of Home Report)</span></span>
                                <span className="font-semibold text-foreground text-right">{formatCurrency(Math.round(displayDec.depositCash))}</span>
                                <span className="text-muted-foreground">Estimated monthly mortgage payment</span>
                                <span className="font-semibold text-foreground text-right">{formatCurrency(monthly)}<span className="text-muted-foreground">/mo</span></span>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.12em] text-foreground mb-2">Buying costs</p>
                              <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular-nums">
                                <span className="text-muted-foreground">Total cash</span>
                                <span className="font-semibold text-foreground text-right">{formatCurrency(Math.round(availableCash))}</span>
                                <span className="text-muted-foreground">Overbid paid from cash</span>
                                <span className="font-semibold text-foreground text-right">− {formatCurrency(Math.round(displayDec.overbidCash))}</span>
                                <span className="text-muted-foreground">Deposit</span>
                                <span className="font-semibold text-foreground text-right">− {formatCurrency(Math.round(displayDec.depositCash))}</span>
                                <span className="text-muted-foreground">LBTT</span>
                                <span className="font-semibold text-foreground text-right">− {formatCurrency(lbttTotal)}</span>
                                <span className="text-muted-foreground">Solicitor & fees</span>
                                <span className="font-semibold text-foreground text-right">− {formatCurrency(feesTotal)}</span>
                                <span className="font-semibold text-foreground">Cash required</span>
                                <span className="font-heading font-bold text-foreground text-right">= {formatCurrency(totalCash)}</span>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.12em] text-foreground mb-2">{worksNow ? "Cash remaining" : "Shortfall"}</p>
                              <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular-nums">
                                <span className="font-semibold text-foreground">{worksNow ? "Cash remaining after purchase" : "Shortfall"}</span>
                                <span className={`font-heading font-bold text-right ${worksNow ? "text-success" : "text-destructive"}`}>
                                  {worksNow ? "" : "− "}{formatCurrency(Math.abs(remaining))}
                                </span>
                              </div>
                            </div>
                          </div>
                        </section>

                        {/* Optional deep-dive — hidden by default; keep code so it can be re-enabled */}
                        {false && (
                        <Collapsible open={openExplainer === "breakdown"} onOpenChange={(o) => setOpenExplainer(o ? "breakdown" : null)}>
                          <CollapsibleTrigger className="w-full rounded-2xl border border-border bg-card px-5 py-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                            <div className="text-left">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Step by step</p>
                              <p className="text-sm font-medium text-foreground mt-0.5">Show me how every number is calculated</p>
                            </div>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openExplainer === "breakdown" ? "rotate-180" : ""}`} />
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="mt-3 space-y-4">
                              <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <SectionHeader n={1} icon={<Wallet className="h-4 w-4 text-muted-foreground" />} title="You have" caption="This is what funds every purchase — nothing else can go in." />
                                <div className="pb-3">
                                  <EquationRow label="Cash savings" value={Math.round(availableCash)} />
                                  <EquationRow label="Maximum mortgage a lender would offer you" hint="Based on your income, commitments and deposit" op="+" value={maxMortgage} />
                                  <EquationRow label="Total buying power" op="=" value={Math.round(totalBuyingPower)} />
                                </div>
                              </section>
                              <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <SectionHeader n={2} icon={<Home className="h-4 w-4 text-muted-foreground" />} title="The property" caption="The surveyor's valuation. Scottish lenders base your mortgage on this — not the price you offer." />
                                <div className="pb-3">
                                  <EquationRow label="Home Report value" value={Math.round(displayDec.homeReport)} bold />
                                </div>
                              </section>
                              <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <SectionHeader n={3} icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />} title="Your offer" caption={`Homes in ${selectedRegion.label} typically sell above the Home Report. The extra comes from your own cash — a lender won't fund it.`} />
                                <div className="pb-3">
                                  <EquationRow label="Home Report" value={Math.round(displayDec.homeReport)} />
                                  <EquationRow label={`Expected overbid (${fmtPct(currentOverbid)}%)`} op="+" value={Math.round(displayDec.overbidCash)} />
                                  <EquationRow label="Your offer price" op="=" value={offerPrice} />
                                </div>
                              </section>
                              <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <SectionHeader n={4} icon={<Landmark className="h-4 w-4 text-muted-foreground" />} title="The mortgage & your deposit" caption="Your mortgage is a share of the Home Report, not your offer. That's why offering more doesn't get you a bigger loan." />
                                <div className="pb-3">
                                  <EquationRow label="Home Report" value={Math.round(displayDec.homeReport)} />
                                  <EquationRow label={`Mortgage from your lender (${ltvPct}% of Home Report)`} op="−" value={Math.round(displayDec.mortgageAmount)} />
                                  <EquationRow label="Deposit you contribute" op="=" value={Math.round(displayDec.depositCash)} />
                                </div>
                              </section>
                              <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <SectionHeader n={5} icon={<PiggyBank className="h-4 w-4 text-muted-foreground" />} title="Cash you need before moving day" caption="Everything the mortgage doesn't cover — you'll need this in the bank before completion." />
                                <div className="pb-3">
                                  <EquationRow label="Deposit" value={Math.round(displayDec.depositCash)} />
                                  <EquationRow label="Overbid (paid in cash — lender won't fund this)" op="+" value={Math.round(displayDec.overbidCash)} />
                                  <EquationRow label="LBTT (Scottish stamp duty on your offer price)" op="+" value={lbttTotal} />
                                  <EquationRow label="Solicitor & buying fees" op="+" value={feesTotal} />
                                  <EquationRow label="Total cash required" op="=" value={totalCash} />
                                </div>
                              </section>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                        )}

                        {/* 4. Primary CTAs — verdict-driven. The next action changes with the status:
                            green → book a DIP; tight/amber → optimise; red → find a scenario that works. */}
                        {status === "green" ? (
                          <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 sm:p-5 space-y-3">
                            <Button
                              className="w-full min-h-[3.25rem] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold"
                              onClick={jumpToBroker}
                            >
                              Get my Decision in Principle
                              <ArrowRight className="h-5 w-5 ml-1" />
                            </Button>
                            <p className="text-xs text-muted-foreground text-center">Confirm this with a lender and see which mortgages you qualify for.</p>
                          </div>
                        ) : status === "tight" || status === "amber" ? (
                          <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 sm:p-5 space-y-3">
                            <Button
                              className="w-full min-h-[3.25rem] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold"
                              onClick={() => jumpToSimulator({
                                overbidPct: fitsWithLowerOverbid && feasibleOverbidPct !== null ? feasibleOverbidPct : currentOverbid,
                                depositPct: effectiveDepPct,
                                homeReport: hrValue,
                              })}
                            >
                              Make this more comfortable
                              <ArrowRight className="h-5 w-5 ml-1" />
                            </Button>
                            <p className="text-xs text-muted-foreground text-center">Starts from the affordable plan above — tweak deposit, overbid or term to build more breathing room.</p>
                            <button
                              type="button"
                              onClick={jumpToBroker}
                              className="w-full text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                            >
                              Or speak to a broker
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 sm:p-5 space-y-3">
                            <Button
                              className="w-full min-h-[3.25rem] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold"
                              onClick={() => jumpToSimulator({
                                overbidPct: 0,
                                depositPct: effectiveDepPct,
                                homeReport: hrValue,
                              })}
                            >
                              See what would make this work
                              <ArrowRight className="h-5 w-5 ml-1" />
                            </Button>
                            <p className="text-xs text-muted-foreground text-center">Try adjusting your deposit, overbid or rate to find a scenario that fits.</p>
                            <button
                              type="button"
                              onClick={jumpToBroker}
                              className="w-full text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                            >
                              Or speak to a broker
                            </button>
                          </div>
                        )}


                        {/* 5. Assumptions */}
                        <Collapsible open={showAssumptions} onOpenChange={setShowAssumptions}>
                          <CollapsibleTrigger className="w-full rounded-2xl border border-border bg-card px-5 py-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                            <div className="text-left">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Assumptions used</p>
                              <p className="text-sm font-medium text-foreground mt-0.5">See where these numbers come from</p>
                            </div>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showAssumptions ? "rotate-180" : ""}`} />
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="mt-2 rounded-2xl border border-border bg-card divide-y divide-border/60">
                              {[
                                { label: "Mortgage LTV", value: `${ltvPct}%`, editable: true },
                                { label: "Expected overbid", value: `${fmtPct(currentOverbid)}% in ${selectedRegion.label}`, editable: true },
                                { label: "Mortgage rate", value: `${(exploreRate ?? DEFAULT_RATE).toFixed(2)}%`, editable: true },
                                { label: "Mortgage term", value: `${exploreTerm ?? DEFAULT_TERM} years`, editable: true },
                                { label: "Estimated solicitor fees", value: formatCurrency(Math.round(displayDec.fees)), editable: false },
                                { label: "LBTT rates", value: "Current Scottish bands", editable: false },
                                { label: "Your maximum Home Report", value: formatCurrency(maxHR), editable: false },
                              ].map((a) => (
                                <div key={a.label} className="px-5 py-3 flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="text-sm text-foreground">{a.label}</p>
                                    <p className="text-xs text-muted-foreground tabular-nums">{a.value}</p>
                                  </div>
                                  {a.editable && (
                                    <button
                                      onClick={() => jumpToSimulator()}
                                      className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                                    >
                                      <Pencil className="h-3 w-3" /> Edit
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>

                        {/* Save action */}
                        <div className="flex">
                          {!resultsSaved ? (
                            <Button
                              variant="ghost"
                              className="flex-1 min-h-[2.75rem] rounded-xl text-sm"
                              onClick={async () => {
                                if (!user) {
                                  try { localStorage.setItem("ayehome:pending-save", "1"); } catch {}
                                  toast({ title: "Quick sign up", description: "Create a free account — we'll save this scenario automatically." });
                                  navigate("/auth", { state: { from: window.location.pathname + window.location.search } });
                                  return;
                                }
                                const { success, error } = await saveQuote({
                                  buyerType: isFirstTimeBuyer ? 'first-time' : 'homeowner',
                                  applicants,
                                  salary1,
                                  salary2: applicants === 2 ? salary2 : 0,
                                  deposit: availableCash,
                                  comfortLevel: comfortLabel,
                                  maxProperty: explore.homeReport,
                                  monthlyPayment: Math.round(explore.monthlyPayment),
                                  lbtt: explore.lbtt,
                                  monthlyTakeHome: monthlyTakeHome,
                                  cashBuffer: explore.cashRemaining,
                                });
                                if (success) {
                                  setResultsSaved(true);
                                  toast({ title: "Quote saved!", description: "View it in My Quotes." });
                                } else {
                                  toast({ title: "Error", description: error || "Couldn't save — please try again.", variant: "destructive" });
                                }
                              }}
                            >
                              <Save className="h-4 w-4 mr-2" /> Save this scenario
                            </Button>
                          ) : (
                            <div className="flex-1 bg-success-light border border-success-border rounded-xl p-3 text-center text-sm text-success font-medium">
                              ✓ Saved · <button onClick={() => navigate("/quotes")} className="text-primary hover:underline">View My Quotes</button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex gap-3">
                    <BackButton onClick={goBack} />
                  </div>
                </div>
              );
            })()}










            {/* STEP: SCENARIO — adjustment controls + live output (no verdict here) */}
            {currentStepName === "SIMULATOR" && (() => {
              // Same single source of truth as DECISION — never recompute locally.
              const power = getPurchasePower(result, totalCommitments);
              const maxHr = power.maxHomeReport;
              const hrValue = exploreHomeReport ?? maxHr;
              const ltvTooHigh = explore.ltv > 95;
              const cashShort = explore.needMore > 0 || explore.cashRemaining < 0;
              

              // Quick scenario presets — purely shift slider state.
              const currentDep = exploreDepositPct ?? 5;
              const currentOb = exploreOverbidPct ?? overbidPercent;
              const currentRate = exploreRate ?? DEFAULT_RATE;
              const currentTerm = exploreTerm ?? DEFAULT_TERM;
              const applyScenario = (kind: string) => {
                const hr = hrValue || 0;
                switch (kind) {
                  case "lower-monthly": {
                    setExploreTerm(Math.min(35, Math.max(currentTerm, 30)));
                    setExploreOverbidPct(Math.max(0, Math.round((currentOb - 2) * 2) / 2));
                    break;
                  }
                  case "keep-savings": {
                    setExploreDepositPct(Math.max(5, Math.round((currentDep - 5) * 2) / 2));
                    break;
                  }
                  case "increase-deposit": {
                    if (hr > 0) {
                      const addPct = (5000 / hr) * 100;
                      const cap = availableCash > 0 ? Math.min(100, (availableCash / hr) * 100) : 100;
                      setExploreDepositPct(Math.min(cap, Math.round((currentDep + addPct) * 2) / 2));
                    }
                    break;
                  }
                  case "offer-confidently": {
                    setExploreOverbidPct(Math.min(50, Math.round((currentOb + 2) * 2) / 2));
                    break;
                  }
                  case "reduce-interest": {
                    setExploreTerm(Math.max(15, currentTerm - 5));
                    break;
                  }
                }
              };

              // Contextual insight — compare to the seeded/regional baseline.
              const baseDep = Math.round(result.final.depositPct);
              const baseOb = overbidPercent;
              const baseRate = DEFAULT_RATE;
              const baseTerm = DEFAULT_TERM;
              let insight: { tone: "good" | "info" | "warn"; title: string; body: string } | null = null;
              if (currentDep > baseDep + 0.5) {
                insight = { tone: "good", title: "Nice — bigger deposit", body: "A larger deposit reduces your loan-to-value and lowers your monthly repayments." };
              } else if (currentTerm < baseTerm) {
                insight = { tone: "good", title: "Shorter term", body: "You'll pay your mortgage off sooner and pay significantly less interest overall." };
              } else if (currentOb < baseOb - 0.5) {
                insight = { tone: "info", title: "Lower overbid", body: "Offering closer to Home Report means you'll need less cash upfront." };
              } else if (currentRate > baseRate + 0.1) {
                insight = { tone: "warn", title: "Higher rate assumption", body: "Higher rates increase monthly payments. A broker may be able to find more competitive deals." };
              } else if (currentTerm > baseTerm) {
                insight = { tone: "info", title: "Longer term", body: "A longer term lowers monthly payments but increases total interest paid." };
              } else if (currentOb > baseOb + 0.5) {
                insight = { tone: "info", title: "Stronger offer", body: "A higher overbid uses more cash, but can win in a competitive bidding situation." };
              }

              return (
                <div className="space-y-5" id="simulator-play" data-mode="scenario">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-heading font-bold text-foreground">Improve this plan</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Start from the affordable plan and tune it — smaller overbid, bigger deposit, longer term — to see how the offer, monthly payment and cash buffer respond.
                    </p>
                  </div>

                  {simulatorSeededFromDecision && (
                    <div className="bg-success-light/60 border border-success/30 rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-success">Starting from your affordable scenario</p>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Loaded from your property check — overbid, deposit and offer match the verdict.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="text-xs font-semibold text-primary underline underline-offset-2 hover:no-underline"
                        onClick={() => {
                          setExploreOverbidPct(null);
                          setExploreDepositPct(Math.round(result.final.depositPct));
                          setExploreRate(DEFAULT_RATE);
                          setExploreTerm(DEFAULT_TERM);
                          setSimulatorSeededFromDecision(false);
                        }}
                      >
                        Reset to regional assumptions
                      </button>
                    </div>
                  )}

                  {/* Current plan — live summary card */}
                  <div className="md:sticky md:top-2 z-10 bg-card border-2 border-primary/30 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Current plan</p>
                      <p className="text-[10px] text-muted-foreground">Updates live</p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Offer price</p>
                        <p className="text-lg font-heading font-bold text-foreground tabular-nums">{formatCurrency(explore.offerPrice)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Monthly payment</p>
                        <p className="text-lg font-heading font-bold text-foreground tabular-nums">{formatCurrency(Math.round(explore.monthlyPayment))}/mo</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Mortgage</p>
                        <p className="text-lg font-heading font-bold text-foreground tabular-nums">{formatCurrency(explore.mortgageAmount)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Cash remaining</p>
                        <p className={`text-lg font-heading font-bold tabular-nums ${cashShort ? "text-destructive" : "text-foreground"}`}>
                          {cashShort ? `-${formatCurrency(Math.max(explore.needMore, Math.abs(explore.cashRemaining)))}` : formatCurrency(explore.cashRemaining)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground" title="Scottish lenders calculate LTV against the Home Report value, not your offer price.">LTV</p>
                        <p className={`text-lg font-heading font-bold tabular-nums ${ltvTooHigh ? "text-destructive" : "text-foreground"}`}>{Math.round(explore.ltv)}%</p>
                      </div>
                      {(() => {
                        const buyerFees = explore.fees ?? DEFAULT_LEGAL_FEES;
                        const sellFees = isMover && totalEstimatedSalePrice > 0 ? SELLING_FEES_TOTAL : 0;
                        const totalFees = buyerFees + sellFees;
                        return (
                          <div title={`Buyer-side £${buyerFees.toLocaleString()}${sellFees > 0 ? ` + selling £${sellFees.toLocaleString()}` : ""}. Already deducted from cash remaining.`}>
                            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Buying costs</p>
                            <p className="text-lg font-heading font-bold text-foreground tabular-nums">{formatCurrency(totalFees)}</p>
                          </div>
                        );
                      })()}
                    </div>
                    <div className="border-t border-border pt-2 flex items-baseline justify-between">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Your borrowing limit</p>
                      <p className="text-sm font-heading font-bold text-foreground tabular-nums">{formatCurrency(maxHr)} <span className="text-[10px] text-muted-foreground font-normal">(unchanged)</span></p>
                    </div>
                  </div>

                   {/* Controls */}
                  <div className="bg-card border border-border rounded-2xl p-5 space-y-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-1">Home Report</p>
                      <MobileCurrencyInput
                        label=""
                        value={hrValue}
                        onChange={setExploreHomeReport}
                        min={50000} max={1500000}
                      />
                    </div>
                    <MobileSliderRow
                      label="Deposit"
                      value={exploreDepositPct ?? 5}
                      onChange={(v) => setExploreDepositPct(Math.round(v * 2) / 2)}
                      min={0} max={100} step={0.5}
                      inlineRight={`${fmtPct(exploreDepositPct ?? 5)}% · ${formatCurrency(explore.depositCash)}`}
                      editable unit="%"
                      cashValue={explore.depositCash}
                      onCashChange={(cash) => {
                        const hr = exploreHomeReport ?? 0;
                        if (hr <= 0) return;
                        const pct = Math.max(0, Math.min(100, Math.round((cash / hr) * 1000) / 10));
                        setExploreDepositPct(pct);
                      }}
                    />
                    <MobileSliderRow
                      label="Overbid"
                      value={exploreOverbidPct ?? overbidPercent}
                      onChange={(v) => setExploreOverbidPct(Math.round(v * 2) / 2)}
                      min={0} max={50} step={0.5}
                      inlineRight={`${(exploreOverbidPct ?? overbidPercent).toFixed(1)}% · ${formatCurrency(explore.overbidCash)}`}
                      editable unit="%"
                      cashValue={explore.overbidCash}
                      onCashChange={(cash) => {
                        const hr = exploreHomeReport ?? 0;
                        if (hr <= 0) return;
                        const pct = Math.max(0, Math.min(50, Math.round((cash / hr) * 1000) / 10));
                        setExploreOverbidPct(pct);
                      }}
                    />

                    <MobileRateChips
                      value={exploreRate ?? DEFAULT_RATE}
                      onChange={(v) => setExploreRate(Math.round(v * 10) / 10)}
                      presets={[3.5, 4, 4.5, 5]}
                      min={1} max={10}
                    />
                    <MobileTermSegmented
                      value={exploreTerm ?? DEFAULT_TERM}
                      onChange={setExploreTerm}
                      presets={[5, 10, 15, 20, 25, 30]}
                    />
                  </div>

                  {/* Contextual insight card */}
                  {insight && (
                    <div className={`rounded-2xl border p-4 ${
                      insight.tone === "good" ? "border-success/40 bg-success-light/60" :
                      insight.tone === "warn" ? "border-highlight/50 bg-highlight/10" :
                      "border-border bg-muted/50"
                    }`}>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Insight</p>
                      <p className="text-sm font-heading font-bold text-foreground mt-1">{insight.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{insight.body}</p>
                    </div>
                  )}

                  {/* Broker CTA — bottom. Only shown when the current plan is actually affordable.
                      Invariant: AyeHome never recommends a plan it has already flagged as unaffordable. */}
                  {cashShort || ltvTooHigh ? (
                    <div className="rounded-2xl border-2 border-destructive/40 bg-destructive/5 p-5 space-y-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-destructive">This plan doesn't fit your budget</p>
                      <h3 className="text-lg font-heading font-bold text-foreground">
                        {cashShort
                          ? `You'd be ${formatCurrency(Math.max(explore.needMore, Math.abs(explore.cashRemaining)))} short on cash at closing.`
                          : `The mortgage is ${Math.round(explore.ltv)}% of the Home Report — Scottish lenders cap at 95%.`}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {cashShort
                          ? "Lower the overbid, use more of your savings as deposit, or extend the term to bring cash remaining back above zero."
                          : "Increase your deposit percentage so the loan-to-value drops to 95% or lower."}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-5 space-y-3">
                      <h3 className="text-lg font-heading font-bold text-foreground">Ready to turn this estimate into a real mortgage decision?</h3>
                      <p className="text-sm text-muted-foreground">A Scottish mortgage adviser can:</p>
                      <ul className="text-sm text-foreground space-y-1">
                        <li>✓ confirm your budget</li>
                        <li>✓ identify suitable lenders</li>
                        <li>✓ arrange your Decision in Principle</li>
                        <li>✓ help you buy with confidence</li>
                      </ul>
                      <Button
                        onClick={jumpToBroker}
                        className="w-full min-h-[3.25rem] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold"
                      >
                        Get my Decision in Principle
                        <ArrowRight className="h-5 w-5 ml-1" />
                      </Button>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <BackButton onClick={goBack} />
                    <NavButton onClick={goNext}>Continue</NavButton>
                  </div>
                </div>
              );
            })()}





            {/* STEP: SNAPSHOT — numbers only, independent CTAs */}
            {currentStepName === "NEXT STEPS" && (
              <div className="space-y-5">
                <div className="text-center">
                  <h2 className="text-2xl font-heading font-bold text-foreground">Your Buying Snapshot</h2>
                  <p className="text-sm text-muted-foreground mt-1">{selectedRegion.label}</p>
                </div>

                {/* Headline — user's scenario, always */}
                {(() => {
                  const offer = Math.round(explore.offerPrice);
                  const hr = Math.round(explore.homeReport);
                  const overbidCash = Math.round(explore.overbidCash);
                  const deposit = Math.round(explore.depositCash);
                  const monthly = Math.round(explore.monthlyPayment);
                  return (
                    <div className="bg-card border-2 border-primary/30 rounded-2xl p-5 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-2">Your scenario · offer price</p>
                      <p className="text-3xl sm:text-4xl font-heading font-black text-foreground tracking-tight break-words tabular-nums leading-tight">
                        {formatCurrency(offer)}
                      </p>
                      <div className="text-xs text-muted-foreground mt-3 space-y-1 px-2 tabular-nums">
                        <p>Bid {formatCurrency(overbidCash)} over Home Report {formatCurrency(hr)}</p>
                        <p>Deposit {formatCurrency(deposit)} ({Math.round(explore.depPct)}%) · {formatCurrency(monthly)}/mo</p>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-3">Adjust on "Make this Property Work"</p>
                    </div>
                  );
                })()}

                {/* Core metrics — always visible, numbers only */}
                <div className="bg-muted rounded-xl p-5 space-y-2">
                  <Row label="Monthly payment" value={`${formatCurrency(Math.round(explore.monthlyPayment))}/mo`} />
                  <Row label="Mortgage" value={formatCurrency(explore.mortgageAmount)} />
                  <Row label="Deposit" value={`${formatCurrency(explore.depositCash)} (${Math.round(explore.depPct)}%)`} />
                  <Row label="LTV" value={`${Math.round(explore.ltv)}%`} />
                  <Row label="LBTT" value={formatCurrency(explore.lbtt)} />
                  {(() => {
                    const buyerFees = explore.fees ?? DEFAULT_LEGAL_FEES;
                    const sellFees = isMover && totalEstimatedSalePrice > 0 ? SELLING_FEES_TOTAL : 0;
                    const totalFees = buyerFees + sellFees;
                    const label = sellFees > 0 ? "Fees (buying + selling)" : "Fees (legal, moving, mortgage)";
                    const tip = sellFees > 0
                      ? `Buyer-side £${buyerFees.toLocaleString()} (legal, moving, mortgage product) + Selling £${sellFees.toLocaleString()} (legal £${SELLING_LEGAL}, agent £${SELLING_COMMISSION}, Home Report £${SELLING_HOME_REPORT}, EPC £${SELLING_EPC}, marketing £${SELLING_MARKETING}).`
                      : `Legal ~£1,456 · Moving ~£500 · Mortgage product ~£999 · Misc ~£45. Already deducted from your cash remaining.`;
                    return (
                      <div title={tip}>
                        <Row label={label} value={formatCurrency(totalFees)} />
                      </div>
                    );
                  })()}
                  <Row label="Cash remaining" value={formatCurrency(explore.cashRemaining)} />
                </div>



                {/* Section heading */}
                <div className="text-center pt-1">
                  <h3 className="text-lg font-heading font-bold text-foreground">Ready to take the next step?</h3>
                </div>

                {/* Conversion-ordered CTAs:
                    1) Get a Decision in Principle  (broker — revenue action)
                    2) Search Properties              (engagement)
                    3) Save Your Results              (return-visit nudge) */}
                <div className="space-y-3" id="broker-cta">
                  {/* 1. PRIMARY — broker / DIP */}
                  {!leadSubmitted && !showBrokerForm && (
                    <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-5 space-y-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Recommended next step</p>
                        <h3 className="text-lg font-heading font-bold text-foreground mt-1">Ready to turn this estimate into a real mortgage decision?</h3>
                        <p className="text-sm text-muted-foreground mt-1">A Scottish mortgage adviser can:</p>
                        <ul className="text-sm text-foreground mt-2 space-y-1">
                          <li>✓ confirm your budget</li>
                          <li>✓ identify suitable lenders</li>
                          <li>✓ arrange your Decision in Principle</li>
                          <li>✓ help you buy with confidence</li>
                        </ul>
                      </div>
                      <Button
                        className="w-full min-h-[3.25rem] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold"
                        onClick={() => setShowBrokerForm(true)}
                      >
                        <Phone className="h-5 w-5 flex-shrink-0" /> Get my Decision in Principle
                      </Button>
                    </div>
                  )}

                  {leadSubmitted && (
                    <div className="bg-success-light border border-success-border rounded-xl p-4 text-center">
                      <p className="text-sm text-success font-medium">We've got your details — a local broker will be in touch shortly.</p>
                    </div>
                  )}

                  {/* 2. SECONDARY — search properties */}
                  <a
                    href={getRightmoveSearchUrl(selectedRegion, Math.round(explore.homeReport))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-colors"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Search</p>
                    <h3 className="text-base font-heading font-bold text-foreground mt-1">Search properties</h3>
                    <p className="text-sm text-muted-foreground mt-1">Browse homes within your target budget on Rightmove.</p>
                  </a>

                  {/* 3. TERTIARY — save results */}
                  {!resultsSaved ? (
                    <button
                      type="button"
                      className="w-full text-left rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-colors"
                      onClick={async () => {
                        if (!user) {
                          try { localStorage.setItem("ayehome:pending-save", "1"); } catch {}
                          toast({ title: "Quick sign up", description: "Create a free account — we'll save your results automatically." });
                          navigate("/auth", { state: { from: window.location.pathname + window.location.search } });
                          return;
                        }
                        const { success, error } = await saveQuote({
                          buyerType: isFirstTimeBuyer ? 'first-time' : 'homeowner',
                          applicants,
                          salary1,
                          salary2: applicants === 2 ? salary2 : 0,
                          deposit: availableCash,
                          comfortLevel: comfortLabel,
                          maxProperty: explore.homeReport,
                          monthlyPayment: Math.round(explore.monthlyPayment),
                          lbtt: explore.lbtt,
                          monthlyTakeHome: monthlyTakeHome,
                          cashBuffer: explore.cashRemaining,
                        });
                        if (success) {
                          setResultsSaved(true);
                          toast({ title: "Quote saved!", description: "View it in My Quotes." });
                        } else {
                          toast({ title: "Error", description: error || "Couldn't save — please try again.", variant: "destructive" });
                        }
                      }}>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Save</p>
                      <h3 className="text-base font-heading font-bold text-foreground mt-1 flex items-center gap-2"><Save className="h-4 w-4" /> Save your results</h3>
                      <p className="text-sm text-muted-foreground mt-1">Come back later — we'll keep your scenario.</p>
                    </button>
                  ) : (
                    <div className="bg-success-light border border-success-border rounded-xl p-4 text-center space-y-1">
                      <p className="text-sm text-success font-medium">✓ Quote saved to your account</p>
                      <button onClick={() => navigate("/quotes")} className="text-xs text-primary hover:underline">View My Quotes →</button>
                    </div>
                  )}

                  {showBrokerForm && !leadSubmitted && (
                    <div className="bg-card border border-border rounded-xl p-5 space-y-4">
                      <div>
                        <h3 className="font-heading font-semibold text-foreground">Talk to a Scottish mortgage broker</h3>
                        <p className="text-xs text-muted-foreground mt-1">A local broker will review your plan and find the best deal. This is completely optional.</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          <span className="font-medium text-foreground">Your privacy:</span> we share your household income as a range (e.g. <span className="font-medium">{toIncomeBand(totalIncome)}</span>), never the exact figure.
                        </p>
                      </div>
                      <div className="space-y-3">
                        <input placeholder="Full name" value={brokerName}
                          onChange={(e) => setBrokerName(e.target.value)}
                          className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors" />
                        <input placeholder="Email" type="email" value={brokerEmail}
                          onChange={(e) => setBrokerEmail(e.target.value)}
                          className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors" />
                        <input placeholder="Mobile number" type="tel" value={brokerPhone}
                          onChange={(e) => setBrokerPhone(e.target.value)}
                          className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors" />
                        <input placeholder="Age (optional)" type="number" value={brokerAge}
                          onChange={(e) => setBrokerAge(e.target.value)}
                          className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors" />
                      </div>

                      {/* GDPR Consent checkboxes */}
                      <div className="space-y-3">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <Checkbox
                            checked={consentData}
                            onCheckedChange={(c) => setConsentData(c === true)}
                            className="mt-0.5"
                          />
                          <span className="text-xs text-muted-foreground leading-relaxed">
                            I agree to my details being used to calculate my affordability estimate and, if I choose, shared with selected regulated mortgage brokers.
                          </span>
                        </label>
                        <label className="flex items-start gap-3 cursor-pointer">
                          <Checkbox
                            checked={consentBroker}
                            onCheckedChange={(c) => setConsentBroker(c === true)}
                            className="mt-0.5"
                          />
                          <span className="text-xs text-muted-foreground leading-relaxed">
                            I agree to be contacted by selected regulated mortgage brokers by phone or email about my enquiry.
                          </span>
                        </label>
                      </div>

                      <Button className="w-full h-12 rounded-xl" disabled={submittingLead || !brokerName || !brokerEmail || !brokerPhone || !consentBroker}
                        onClick={async () => {
                          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                          if (!emailRegex.test(brokerEmail.trim())) {
                            toast({ title: "Invalid email", description: "Please enter a valid email address.", variant: "destructive" });
                            return;
                          }
                          const phoneClean = brokerPhone.replace(/\s/g, '');
                          if (phoneClean.length < 10 || phoneClean.length > 15) {
                            toast({ title: "Invalid phone", description: "Please enter a valid mobile number.", variant: "destructive" });
                            return;
                          }

                          setSubmittingLead(true);
                          const householdIncomeBand = toIncomeBand(totalIncome);
                          const { error } = await supabase.from('broker_leads' as any).insert({
                            full_name: brokerName.trim().slice(0, 100),
                            email: brokerEmail.trim().toLowerCase().slice(0, 255),
                            phone: phoneClean.slice(0, 20),
                            age: brokerAge ? parseInt(brokerAge) : null,
                            user_id: user?.id || null,
                            applicants,
                            // Anonymised: only the income band is sent, never the raw salaries.
                            household_income_band: householdIncomeBand,
                            salary1: 0,
                            salary2: 0,
                            deposit: availableCash,
                            max_property: explore.homeReport,
                            max_mortgage: explore.mortgageAmount,
                            monthly_payment: explore.monthlyPayment,
                            monthly_take_home: monthlyTakeHome,
                            total_commitments: totalCommitments,
                            lbtt: explore.lbtt,
                            ltv: explore.ltv,
                            deposit_pct: explore.depPct,
                            cash_after: explore.cashRemaining,
                            comfort_level: comfortLabel,
                            buyer_type: isFirstTimeBuyer ? 'first-time' : 'homeowner',
                            region: selectedRegion.label,
                            overbid_pct: overbidPercent,
                            interest_rate: explore.rate,
                            term: explore.term,
                          });
                          setSubmittingLead(false);
                          if (error) {
                            toast({ title: "Error", description: "Couldn't submit — please try again.", variant: "destructive" });
                          } else {
                            setLeadSubmitted(true);
                            setShowBrokerForm(false);
                            // Email snapshot to broker
                            const snapshotText = generateBrokerSnapshot({
                              applicants, salary1, salary2,
                              monthlyTakeHome,
                              totalCommitments,
                              deposit,
                              isFirstTimeBuyer,
                              isMover,
                              homeReportValue: explore.homeReport,
                              offerPrice: explore.offerPrice,
                              overbidCash: explore.overbidCash,
                              overbidPct: overbidPercent,
                              depositCash: explore.depositCash,
                              depositPct: explore.depPct,
                              mortgageAmount: explore.mortgageAmount,
                              ltv: explore.ltv,
                              rate: explore.rate,
                              term: explore.term,
                              region: selectedRegion.label,
                              lbtt: explore.lbtt,
                              ads: explore.ads,
                              legalFees: DEFAULT_LEGAL_FEES,
                              totalCashNeeded: explore.totalCashNeeded,
                              cashRemaining: explore.cashRemaining,
                              availableCash,
                              equity: totalEquity,
                              sellingPrice: isMover ? totalEstimatedSalePrice : undefined,
                              mortgageBalance: isMover ? totalMortgageRemaining : undefined,
                              sellingCosts: isMover ? totalSellingCosts : undefined,
                              netSaleProceeds: isMover ? totalEquity : undefined,
                              monthlyPayment: explore.monthlyPayment,
                              stressPayment: explore.stressPayment,
                              comfortLevel: comfortLabel,
                            });
                            supabase.functions.invoke('send-broker-email', {
                              body: {
                                snapshotText,
                                clientName: brokerName.trim(),
                                clientEmail: brokerEmail.trim(),
                                clientPhone: brokerPhone.replace(/\s/g, ''),
                              },
                            }).then(({ error: emailError }) => {
                              if (emailError) {
                                console.error('Broker email failed:', emailError);
                              }
                            });
                            toast({ title: "Submitted!", description: "A local broker will be in touch." });
                          }
                        }}>
                        {submittingLead ? "Submitting..." : "Request my Decision in Principle"}
                      </Button>

                      <Button variant="ghost" className="w-full text-sm text-muted-foreground" onClick={() => setShowBrokerForm(false)}>
                        No thanks, not right now
                      </Button>
                    </div>
                  )}
                </div>

                {/* GDPR trust signal */}
                <div className="text-center space-y-1">
                  <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Shield className="h-3.5 w-3.5" />
                    <span>We'll only share your details if you ask us to.</span>
                    <a href="/privacy" className="text-primary hover:underline">Privacy policy</a>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  AyeHome may earn a referral fee if you connect with an adviser. This does not affect the deals you see.
                </p>
                <p className="text-xs text-muted-foreground text-center">
                  Figures are estimates only. Always consult a qualified mortgage adviser before making financial decisions.
                </p>

                <div className="flex gap-3">
                  <BackButton onClick={goBack} />
                  <Button variant="outline" className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2"
                    onClick={handleStartOver}>
                    <RefreshCw className="h-4 w-4" /> Start over
                  </Button>
                </div>
              </div>
            )}

          </CardContent>
        </Card>
        </div>

        <SideRails
          side="right"
          visible={currentStepName === "NEXT STEPS"}
          maxProperty={Math.round(explore.offerPrice)}
          monthlyPayment={Math.round(explore.monthlyPayment)}
          cashRemaining={Math.round(explore.cashRemaining)}
          availableCash={availableCash}
          region={selectedRegion}
          buyerType={buyerType}
          currentDepositPct={exploreDepositPct ?? 5}
          currentRate={exploreRate ?? DEFAULT_RATE}
          currentTerm={exploreTerm ?? DEFAULT_TERM}
          overbidPct={overbidPercent}
          zone={classifyLifestyle({ monthlyPayment: explore.monthlyPayment, monthlyCommitments: totalCommitments, monthlyTakeHome })}
          onSpeakToBroker={() => {
            setShowBrokerForm(true);
            setTimeout(() => document.getElementById("broker-cta")?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
          }}
        />
      </div>
      )}
    </div>
  );
}

// --- Sub-components ---

function PropertySaleBlock({ label, sellingPrice, onSellingPriceChange, mortgageBalance, onMortgageBalanceChange, currentRate, onCurrentRateChange, yearsLeft, onYearsLeftChange, ercAmount, onErcAmountChange, equity, sellingFees, currentMonthlyPayment }: {
  label: string;
  sellingPrice: number; onSellingPriceChange: (v: number) => void;
  mortgageBalance: number; onMortgageBalanceChange: (v: number) => void;
  currentRate: number; onCurrentRateChange: (v: number) => void;
  yearsLeft: number; onYearsLeftChange: (v: number) => void;
  ercAmount: number; onErcAmountChange: (v: number) => void;
  equity: number; sellingFees: number; currentMonthlyPayment: number;
}) {
  const grossEquity = Math.max(0, sellingPrice - mortgageBalance);
  return (
    <div className="space-y-4">
      <h3 className="text-base font-heading font-semibold text-foreground">{label}</h3>
      <CurrencyInput id={`selling-${label}`} label="Expected selling price"
        value={sellingPrice} onChange={onSellingPriceChange} placeholder="250000"
        hint="What you think this home would sell for." />
      <CurrencyInput id={`mortgage-${label}`} label="Outstanding mortgage balance"
        value={mortgageBalance} onChange={onMortgageBalanceChange} placeholder="150000"
        hint="Check your latest mortgage statement." />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">Current rate (%)</Label>
          <input
            type="number" step="0.1" min="0" max="15"
            value={currentRate || ""}
            onChange={(e) => onCurrentRateChange(parseFloat(e.target.value) || 0)}
            placeholder="4.5"
            className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">Years left</Label>
          <input
            type="number" step="1" min="0" max="40"
            value={yearsLeft || ""}
            onChange={(e) => onYearsLeftChange(parseInt(e.target.value) || 0)}
            placeholder="22"
            className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground font-medium focus:border-primary focus:outline-none transition-colors"
          />
        </div>
      </div>

      <CurrencyInput id={`erc-${label}`} label="Early repayment charge (£)"
        value={ercAmount} onChange={onErcAmountChange} placeholder="0"
        hint="Leave at £0 if you're porting your mortgage or staying with the same lender — most lenders waive the ERC when you move the loan to your new property (or remortgage with them within ~3 months). Ask your broker before assuming £0." />

      {sellingPrice > 0 && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Gross equity</span>
            <span className="font-heading font-medium text-foreground">{formatCurrency(grossEquity)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Selling costs (legal, agent, Home Report, EPC, marketing)</span>
            <span className="font-heading font-medium text-destructive">-{formatCurrency(sellingFees)}</span>
          </div>
          {ercAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Early repayment charge</span>
              <span className="font-heading font-medium text-destructive">-{formatCurrency(ercAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-2">
            <span className="text-sm font-semibold text-foreground">Net equity</span>
            <span className="font-heading font-bold text-foreground">{formatCurrency(equity)}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Sale price − outstanding mortgage − selling fees{ercAmount > 0 ? " − early repayment charge" : ""}. We use the net figure (not gross) for affordability.</p>
          {currentMonthlyPayment > 0 && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Current monthly payment</span>
              <span className="font-heading font-bold text-foreground">{formatCurrency(Math.round(currentMonthlyPayment))}/mo</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SelectionCard({ selected, onClick, icon, title, description }: {
  selected: boolean; onClick: () => void; icon?: React.ReactNode; title: string; description: string;
}) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
        selected ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"
      }`}>
      {icon && <div className="bg-muted rounded-lg p-2.5">{icon}</div>}
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
    </button>
  );
}

function DualInput({ label, value, onChange, min, max, step, format, prefix, suffix, manualMax }: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step: number; format: (v: number) => string;
  prefix?: string; suffix?: string; inputStep?: number;
  manualMax?: number; manualPrefix?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [textVal, setTextVal] = useState("");
  const [effectiveMax, setEffectiveMax] = useState(max);

  // Expand slider range if external value exceeds current max
  useEffect(() => {
    if (value > effectiveMax) setEffectiveMax(value);
  }, [value, effectiveMax]);

  const commit = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    if (cleaned === "" || cleaned === ".") {
      setFocused(false);
      return;
    }
    const parsed = parseFloat(cleaned);
    if (!isNaN(parsed) && parsed >= 0) {
      const hardMax = manualMax ?? max;
      const clamped = Math.max(min, Math.min(hardMax, parsed));
      if (clamped > max) setEffectiveMax(clamped);
      else if (effectiveMax > max) setEffectiveMax(max);
      onChange(clamped);
    }
    setFocused(false);
  };

  // Strip prefix/suffix from formatted value for resting state — spans render them
  const restingDisplay = format(value)
    .replace(prefix ?? "", "")
    .replace(suffix ?? "", "")
    .trim();
  const displayed = focused ? textVal : restingDisplay;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
        <div className="flex items-center gap-1">
          {prefix && <span className="text-sm font-heading font-bold text-primary">{prefix}</span>}
          <input
            type="text"
            inputMode="decimal"
            value={displayed}
            onFocus={(e) => {
              setTextVal(String(value));
              setFocused(true);
              requestAnimationFrame(() => e.target.select());
            }}
            onChange={(e) => setTextVal(e.target.value.replace(/[^0-9.]/g, ""))}
            onBlur={() => commit(textVal)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
              if (e.key === "Escape") { setFocused(false); }
            }}
            className="w-28 text-right rounded-md bg-transparent px-1 py-0.5 text-sm font-heading font-bold text-primary border border-transparent hover:border-border focus:border-primary focus:bg-background focus:outline-none transition-colors cursor-text"
            aria-label={label}
          />
          {suffix && <span className="text-sm font-heading font-bold text-primary">{suffix}</span>}
        </div>
      </div>
      <Slider
        value={[value]}
        onValueChange={([v]) => { if (focused) setFocused(false); onChange(v); }}
        min={min}
        max={effectiveMax}
        step={step}
      />
    </div>
  );
}

function DisclosureSection({ icon, title, subtitle, defaultOpen = false, children }: {
  icon: React.ReactNode; title: string; subtitle: string; defaultOpen?: boolean; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="w-full flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
        <div className="bg-muted rounded-lg p-2 text-muted-foreground">{icon}</div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-1 pt-3 space-y-3">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-0 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}

function Tile({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="bg-background border border-border/60 shadow-sm rounded-2xl p-4 sm:p-5 min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80 leading-tight">{label}</p>
      <p className={`text-xl sm:text-2xl font-heading font-bold mt-1.5 tabular-nums leading-tight whitespace-nowrap ${danger ? "text-destructive" : "text-foreground"}`}>{value}</p>
    </div>
  );
}

function MetricRow({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5 sm:py-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground min-w-0 truncate">{label}</p>
      <p className={`text-xl sm:text-2xl font-heading font-bold tabular-nums whitespace-nowrap text-right shrink-0 ${danger ? "text-destructive" : "text-foreground"}`}>{value}</p>
    </div>
  );
}



function NavButton({ onClick, children, disabled }: { onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <Button onClick={onClick} disabled={disabled}
      className="flex-1 min-w-0 h-auto min-h-12 py-2 px-3 text-sm sm:text-base rounded-xl bg-muted text-foreground hover:bg-muted-foreground/10 disabled:opacity-50 whitespace-normal leading-tight">
      <span className="flex-1 min-w-0">{children}</span>
      <ArrowRight className="ml-2 h-4 w-4 shrink-0" />
    </Button>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick} variant="outline" className="h-12 rounded-xl px-6">
      <ArrowLeft className="h-4 w-4" />
    </Button>
  );
}

// ───────── ConstraintBanner — always-on "limited by X" feedback ─────────

function ConstraintBanner({ binding, monthlyCommitments, targetMonthly, achievedMonthly, incomeMortgageMax, availableCash }: {
  binding: "income" | "cash" | "both";
  monthlyCommitments: number;
  targetMonthly: number;
  achievedMonthly: number;
  incomeMortgageMax: number;
  availableCash: number;
}) {
  const label =
    binding === "cash" ? "Limited by cash"
    : binding === "income" ? "Limited by income"
    : "Limited by income and cash";

  const sub =
    binding === "cash" ? `Cash available: ${formatCurrency(availableCash)}`
    : binding === "income" ? `Max mortgage at your income: ${formatCurrency(incomeMortgageMax)}${monthlyCommitments > 0 ? ` (incl. ${formatCurrency(monthlyCommitments)}/mo commitments)` : ""}`
    : `Capped by both income (${formatCurrency(incomeMortgageMax)}) and cash (${formatCurrency(availableCash)})`;

  const delta = Math.max(0, achievedMonthly - targetMonthly);

  return (
    <div className="bg-highlight/10 border border-highlight/40 rounded-xl p-3 text-sm space-y-0.5">
      <p className="font-semibold text-foreground">{label}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
      {targetMonthly > 0 && achievedMonthly > 0 && (
        <p className="text-xs text-muted-foreground">
          Target {formatCurrency(targetMonthly)}/mo · current {formatCurrency(achievedMonthly)}/mo
          {delta > 0 ? ` · ${formatCurrency(delta)} above target capacity` : ""}
        </p>
      )}
    </div>
  );
}

// ───────── Mobile-only Adjust-step inputs (≥44px touch targets) ─────────


function MobileCurrencyInput({ label, value, onChange, min, max }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number;
}) {
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState("");
  const display = focused ? text : (value > 0 ? value.toLocaleString("en-GB") : "");
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base font-heading font-bold text-primary pointer-events-none">£</span>
        <input
          type="text"
          inputMode="numeric"
          value={display}
          onFocus={(e) => { setText(String(value)); setFocused(true); requestAnimationFrame(() => e.target.select()); }}
          onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, ""))}
          onBlur={() => {
            const parsed = Number(text.replace(/,/g, "")) || 0;
            const clamped = Math.max(min, Math.min(max, parsed));
            onChange(clamped);
            setFocused(false);
          }}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          className="w-full min-h-[48px] rounded-xl border-2 border-border bg-background pl-8 pr-3 text-lg font-heading font-bold text-foreground focus:border-primary focus:outline-none transition-colors"
          aria-label={label}
        />
      </div>
    </div>
  );
}

function MobileSliderRow({ label, value, onChange, min, max, step, inlineRight, editable, unit, subLabel, cashValue, onCashChange }: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step: number; inlineRight: string;
  editable?: boolean; unit?: string; subLabel?: string;
  cashValue?: number; onCashChange?: (cash: number) => void;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const [cashDraft, setCashDraft] = React.useState<string | null>(null);
  const isHalfStep = step < 1;
  const display = draft ?? (isHalfStep ? String(Number(value.toFixed(1))) : String(Math.round(value)));
  const commit = (raw: string) => {
    const stripped = raw.replace(/^0+(?=\d)/, "");
    if (stripped === "" || stripped === "-" || stripped === ".") { setDraft(stripped); return; }
    const n = Number(stripped);
    if (Number.isFinite(n)) {
      const clamped = Math.max(min, Math.min(max, n));
      setDraft(stripped);
      setCashDraft(null);
      onChange(clamped);
    }
  };
  const bump = (delta: number) => {
    const raw = value + delta;
    // Snap to step grid to avoid float drift
    const snapped = Math.round(raw / step) * step;
    const next = Math.max(min, Math.min(max, Number(snapped.toFixed(2))));
    setDraft(null);
    setCashDraft(null);
    onChange(next);
  };
  const cashDisplay = cashDraft ?? (cashValue !== undefined ? String(Math.round(cashValue)) : "");
  const commitCash = (raw: string) => {
    const stripped = raw.replace(/[^0-9]/g, "");
    if (stripped === "") { setCashDraft(stripped); return; }
    const n = Number(stripped);
    if (Number.isFinite(n) && onCashChange) {
      setCashDraft(stripped);
      setDraft(null);
      onCashChange(n);
    }
  };
  return (
    <div className="space-y-3 py-1">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Label className="text-sm font-medium text-muted-foreground">{label}</Label>
        {editable ? (
          <div className="flex items-center gap-2 whitespace-nowrap flex-wrap justify-end">
            <button
              type="button"
              onClick={() => bump(-step)}
              className="h-9 w-9 rounded-lg border border-border bg-background text-base font-bold text-foreground hover:border-primary transition-colors"
              aria-label={`Decrease ${label}`}
            >−</button>
            <input
              type="text"
              inputMode="decimal"
              value={display}
              onFocus={(e) => e.target.select()}
              onChange={(e) => commit(e.target.value)}
              onBlur={() => setDraft(null)}
              className="w-16 h-9 text-right rounded-lg border border-border bg-background px-2 text-base font-heading font-bold text-primary tabular-nums focus:border-primary focus:outline-none"
            />
            {unit && <span className="text-base font-heading font-bold text-primary">{unit}</span>}
            <button
              type="button"
              onClick={() => bump(step)}
              className="h-9 w-9 rounded-lg border border-border bg-background text-base font-bold text-foreground hover:border-primary transition-colors"
              aria-label={`Increase ${label}`}
            >+</button>
            {onCashChange && cashValue !== undefined ? (
              <div className="flex items-center gap-1 ml-1">
                <span className="text-sm text-muted-foreground">·</span>
                <span className="text-sm font-heading font-bold text-primary">£</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cashDisplay}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => commitCash(e.target.value)}
                  onBlur={() => setCashDraft(null)}
                  aria-label={`${label} cash amount`}
                  className="w-24 h-9 text-right rounded-lg border border-border bg-background px-2 text-sm font-heading font-bold text-primary tabular-nums focus:border-primary focus:outline-none"
                />
              </div>
            ) : (
              subLabel && <span className="text-sm text-muted-foreground ml-1 whitespace-nowrap tabular-nums">{subLabel}</span>
            )}
          </div>
        ) : (
          <span className="text-sm font-heading font-bold text-primary whitespace-nowrap">{inlineRight}</span>
        )}
      </div>
      <div className="min-h-[44px] flex items-center">
        <Slider value={[value]} onValueChange={([v]) => { setDraft(null); setCashDraft(null); onChange(v); }} min={min} max={max} step={step} className="w-full" />
      </div>
    </div>
  );
}


function MobileRateChips({ value, onChange, presets, min, max }: {
  value: number; onChange: (v: number) => void; presets: number[]; min: number; max: number;
}) {
  const isPreset = presets.some((p) => Math.abs(p - value) < 0.05);
  const step = (delta: number) => {
    const next = Math.round((value + delta) * 10) / 10;
    onChange(Math.max(min, Math.min(max, next)));
  };
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label className="text-xs font-medium text-muted-foreground">Interest rate</Label>
        <span className="text-sm font-heading font-bold text-primary">{value.toFixed(2)}%</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => step(-0.1)}
          className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-border bg-background text-lg font-bold text-foreground hover:border-primary active:bg-muted transition-colors"
          aria-label="Decrease rate"
        >−</button>
        <div className="flex-1 grid grid-cols-5 gap-1.5">
          {presets.map((p) => {
            const active = Math.abs(p - value) < 0.05;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                className={`min-h-[44px] rounded-xl text-sm font-heading font-semibold transition-colors border-2 ${active ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:border-primary"}`}
              >{p}%</button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => step(0.1)}
          className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-border bg-background text-lg font-bold text-foreground hover:border-primary active:bg-muted transition-colors"
          aria-label="Increase rate"
        >+</button>
      </div>
      <p className="text-[11px] text-muted-foreground">Changes monthly payment and total buying power.</p>
      {!isPreset && (
        <p className="text-xs text-muted-foreground">Custom rate</p>
      )}
    </div>
  );
}

function MobileTermSegmented({ value, onChange, presets }: {
  value: number; onChange: (v: number) => void; presets: number[];
}) {
  const sorted = [...presets].sort((a, b) => a - b);
  const isPreset = sorted.includes(value);
  const step = (delta: number) => {
    // Step through the realistic preset ladder (5/10/15/20/25/30) only.
    // If the user is mid-ladder, snap to the next/previous preset.
    if (delta > 0) {
      const next = sorted.find((p) => p > value);
      if (next !== undefined) onChange(next);
    } else {
      const prev = [...sorted].reverse().find((p) => p < value);
      if (prev !== undefined) onChange(prev);
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label className="text-xs font-medium text-muted-foreground">Mortgage term</Label>
        <span className="text-sm font-heading font-bold text-primary tabular-nums">{value} years</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={value <= sorted[0]}
          className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-border bg-background text-lg font-bold text-foreground hover:border-primary active:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Shorter term"
        >−</button>
        <div className="flex-1 grid grid-cols-6 gap-1.5">
          {sorted.map((p) => {
            const active = p === value;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-heading font-semibold transition-colors border-2 ${active ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:border-primary"}`}
              >{p}</button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={value >= sorted[sorted.length - 1]}
          className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-border bg-background text-lg font-bold text-foreground hover:border-primary active:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Longer term"
        >+</button>
      </div>
      <p className="text-[11px] text-muted-foreground">Years. Shorter = bigger monthly payment, less interest overall.</p>
      {!isPreset && (
        <p className="text-xs text-muted-foreground">Custom term: {value} years</p>
      )}
    </div>
  );
}


