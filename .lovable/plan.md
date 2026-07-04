## Why nothing looked updated

The previous edits landed in `src/pages/Home.tsx`, but that component is mounted at `/welcome`. The route `/` renders `src/pages/Index.tsx` → `<Calculator />`, and the landing hero copy ("What's the maximum you can pay for a house right now?" / "Find my maximum") lives inline in `src/components/Calculator.tsx` around lines 654–662. That's why the preview on `/` still shows the old copy.

## Changes

### 1. `src/components/Calculator.tsx` — landing hero (~lines 654–662)

Reframe from "maximum ceiling" to "what you can really buy in Scotland":

- Headline: `What's the maximum you can pay for a house right now?`
  → `Find out what you can really buy in Scotland`
- Subtext: `Scottish lending rules, real overbid cash, live LBTT — get your true ceiling in under a minute.`
  → `Mortgage calculators tell you what a bank will lend. AyeHome tells you what that can actually buy — once Home Reports, overbids and buying costs are taken into account.`
- CTA button label: `Find my maximum` → `Find my budget`
- If there's a footer/trust strip line near this hero mentioning "true ceiling" or "maximum", align it with the new framing (e.g. "Built on Scottish lending rules + live LBTT · Real broker criteria" stays; anything referencing "maximum/ceiling" gets softened to "your realistic Scottish budget").

### 2. `src/pages/Index.tsx` — page metadata

- `<title>` and matching `og:title`: `What's the maximum you can pay for a house? – AyeHome`
  → `Find out what you can really buy in Scotland – AyeHome`
- `<meta name="description">` and `og:description`: replace "true maximum / your true ceiling" wording with:
  `Mortgage calculators tell you what a bank will lend. AyeHome tells you what that can actually buy in Scotland — real lending rules, live LBTT, real overbid cash.`

### 3. Also update `index.html` defaults if they still reference "maximum you can pay"

Quick check of `index.html` `<title>` / `<meta name="description">` / OG tags — if they carry the old "maximum" copy, update to match Index.tsx so the pre-hydration HTML and social previews are consistent.

### Out of scope

- No changes to `src/pages/Home.tsx` (already updated, lives at `/welcome`).
- No changes to Budget results, Check-a-Property CTAs, or Make it Work — those already shipped.
- No route changes; `/` continues to render the calculator.

## Technical notes

- Edits are copy-only; no state, logic, or component structure changes.
- After editing, flush HMR and visually confirm the hero on `/` reads "Find out what you can really buy in Scotland" with the "Find my budget" CTA.
- Run `tsgo --noEmit` as a sanity check (should be a no-op for pure JSX text changes).
