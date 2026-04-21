"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import type { Allergy, CookingLevel, MealGoal, UserConstraints } from "@/types";

const ALLERGY_OPTIONS: { value: Allergy; label: string }[] = [
  { value: "dairy",     label: "Dairy"     },
  { value: "eggs",      label: "Eggs"      },
  { value: "peanuts",   label: "Peanuts"   },
  { value: "tree_nuts", label: "Tree Nuts" },
  { value: "soy",       label: "Soy"       },
  { value: "gluten",    label: "Gluten"    },
  { value: "shellfish", label: "Shellfish" },
];

const GOAL_OPTIONS: { value: MealGoal; label: string; desc: string; mark: string }[] = [
  { value: "cheapest",     label: "Lowest Cost",     desc: "Stretch every dollar",      mark: "$" },
  { value: "high_protein", label: "High Protein",    desc: "Great for active families", mark: "↑" },
  { value: "balanced",     label: "Balanced Family", desc: "Variety for everyone",       mark: "◉" },
  { value: "weight_loss",  label: "Lighter Meals",   desc: "Lower calorie focus",        mark: "◌" },
];

const COOKING_OPTIONS: { value: CookingLevel; label: string }[] = [
  { value: "very_basic", label: "Very basic" },
  { value: "moderate",   label: "Moderate"   },
  { value: "flexible",   label: "Flexible"   },
];

const DAY_OPTIONS = [3, 5, 7, 10, 14];

// Receipt-style section divider — dashed border with monospaced label
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-t border-dashed border-[--bb-cream-border] pt-8 pb-1 mb-6">
      <p className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-warm-muted]">
        {children}
      </p>
    </div>
  );
}

export default function PlannerPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [budget, setBudget] = useState("");
  const [householdSize, setHouseholdSize] = useState(4);
  const [days, setDays] = useState(7);
  const [goal, setGoal] = useState<MealGoal>("balanced");
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [dislikedInput, setDislikedInput] = useState("");
  const [disliked, setDisliked] = useState<string[]>([]);
  const [cookingLevel, setCookingLevel] = useState<CookingLevel>("moderate");
  const [zipCode, setZipCode] = useState("");
  const [prioritizeFresh, setPrioritizeFresh] = useState(false);
  const [prioritizeShelfStable, setPrioritizeShelfStable] = useState(false);

  function toggleAllergy(a: Allergy) {
    setAllergies((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  }

  function addDisliked() {
    const val = dislikedInput.trim();
    if (val && !disliked.includes(val)) setDisliked((prev) => [...prev, val]);
    setDislikedInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const budgetNum = parseFloat(budget);
    if (!budget || isNaN(budgetNum) || budgetNum < 10) {
      setError("Please enter a budget of at least $10.");
      return;
    }

    setLoading(true);
    try {
      const constraints: UserConstraints = {
        budget: budgetNum,
        householdSize,
        days,
        goal,
        allergies,
        dislikedFoods: disliked,
        cookingLevel,
        zipCode: zipCode || "00000",
        prioritizeFresh,
        prioritizeShelfStable,
      };

      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ constraints }),
      });

      const data = await res.json();
      if (data.error || !data.plan) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      sessionStorage.setItem("budgetbasket_plan", JSON.stringify(data.plan));
      sessionStorage.setItem("budgetbasket_constraints", JSON.stringify(constraints));
      router.push("/results");
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[--bb-cream]">
      {/* Nav */}
      <nav className="border-b border-[--bb-cream-border] bg-[--bb-cream]/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="font-display text-lg text-[--bb-ink] tracking-tight">
            BudgetBasket
          </Link>
          <span className="font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-warm-muted]">
            New Plan
          </span>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-12 pb-24">
        {/* Page header */}
        <div className="mb-10 animate-rise">
          <h1 className="font-display text-4xl text-[--bb-ink] mb-2">Your meal plan</h1>
          <p className="text-[--bb-warm-gray] text-sm leading-relaxed">
            We&apos;ll match real Walmart products to your budget and restrictions.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* ── Budget & basics ── */}
          <SectionLabel>Budget &amp; household</SectionLabel>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 mb-2">
            {/* Budget */}
            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="budget"
                className="block font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-warm-muted] mb-3"
              >
                Total budget
              </label>
              <div className="relative">
                <span
                  className="absolute left-0 top-1/2 -translate-y-1/2 font-receipt text-3xl text-[--bb-amber] leading-none select-none"
                  aria-hidden="true"
                >
                  $
                </span>
                <input
                  id="budget"
                  type="number"
                  min={10}
                  placeholder="120"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  required
                  className="w-full pl-8 pb-1 pt-0 font-receipt text-3xl font-semibold text-[--bb-ink] bg-transparent border-0 border-b-2 border-[--bb-cream-border] focus:border-[--bb-forest] focus:outline-none transition-colors duration-150 placeholder:text-[--bb-cream-border]"
                />
              </div>
            </div>

            {/* Household size — ARIA: label + live region so changes are announced */}
            <div className="col-span-2 sm:col-span-1">
              <p
                id="household-label"
                className="font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-warm-muted] mb-3"
              >
                Household size
              </p>
              <div
                className="flex items-center gap-4 pt-1"
                role="group"
                aria-labelledby="household-label"
              >
                <button
                  type="button"
                  aria-label="Decrease household size"
                  onClick={() => setHouseholdSize((s) => Math.max(1, s - 1))}
                  className="w-11 h-11 border border-[--bb-cream-border] text-[--bb-warm-gray] hover:border-[--bb-forest] hover:text-[--bb-forest] rounded transition-colors flex items-center justify-center text-lg font-light"
                >
                  −
                </button>
                <span
                  aria-live="polite"
                  aria-atomic="true"
                  className="font-receipt text-3xl font-semibold text-[--bb-ink] w-6 text-center tabular-nums"
                >
                  {householdSize}
                </span>
                <button
                  type="button"
                  aria-label="Increase household size"
                  onClick={() => setHouseholdSize((s) => Math.min(12, s + 1))}
                  className="w-11 h-11 border border-[--bb-cream-border] text-[--bb-warm-gray] hover:border-[--bb-forest] hover:text-[--bb-forest] rounded transition-colors flex items-center justify-center text-lg font-light"
                >
                  +
                </button>
                <span className="text-sm text-[--bb-warm-muted]">people</span>
              </div>
            </div>

            {/* Days */}
            <div className="col-span-2">
              <p
                id="days-label"
                className="font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-warm-muted] mb-3"
              >
                Number of days
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="days-label">
                {DAY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={days === d}
                    onClick={() => setDays(d)}
                    className={`font-receipt text-xs tracking-widest min-w-[48px] min-h-[44px] px-4 border rounded transition-all duration-150 ${
                      days === d
                        ? "bg-[--bb-forest] text-[--bb-cream] border-[--bb-forest]"
                        : "border-[--bb-cream-border] text-[--bb-warm-gray] hover:border-[--bb-forest] hover:text-[--bb-forest]"
                    }`}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>

            {/* ZIP */}
            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="zip"
                className="block font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-warm-muted] mb-3"
              >
                ZIP code{" "}
                <span className="text-[--bb-cream-border] normal-case tracking-normal font-sans">
                  (local pricing)
                </span>
              </label>
              <Input
                id="zip"
                type="text"
                placeholder="e.g. 90210"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                maxLength={10}
                className="bg-transparent border-[--bb-cream-border] focus-visible:ring-0 focus-visible:border-[--bb-forest] rounded-md text-sm h-9 max-w-[160px] font-receipt"
              />
            </div>
          </div>

          {/* ── Goal ── */}
          <SectionLabel>Meal goal</SectionLabel>

          <div
            className="grid grid-cols-2 gap-2 mb-2"
            role="group"
            aria-label="Meal goal"
          >
            {GOAL_OPTIONS.map((g) => (
              <button
                key={g.value}
                type="button"
                aria-pressed={goal === g.value}
                onClick={() => setGoal(g.value)}
                className={`group p-4 border rounded-lg text-left transition-all duration-150 ${
                  goal === g.value
                    ? "border-[--bb-forest] bg-[--bb-forest] text-[--bb-cream]"
                    : "border-[--bb-cream-border] hover:border-[--bb-forest]/50 bg-[--bb-receipt]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`font-receipt text-base leading-none ${
                      goal === g.value ? "text-[--bb-amber]" : "text-[--bb-warm-muted]"
                    }`}
                    aria-hidden="true"
                  >
                    {g.mark}
                  </span>
                  <div className="font-semibold text-sm">{g.label}</div>
                </div>
                <div
                  className={`text-xs ${
                    goal === g.value ? "text-[--bb-forest-on-dark]" : "text-[--bb-warm-gray]"
                  }`}
                >
                  {g.desc}
                </div>
              </button>
            ))}
          </div>

          {/* ── Cooking level ── */}
          <SectionLabel>Cooking level</SectionLabel>

          <div
            className="flex gap-2 mb-2"
            role="group"
            aria-label="Cooking level"
          >
            {COOKING_OPTIONS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={cookingLevel === c.value}
                onClick={() => setCookingLevel(c.value)}
                className={`min-h-[44px] px-4 text-sm border rounded transition-all duration-150 ${
                  cookingLevel === c.value
                    ? "bg-[--bb-forest] text-[--bb-cream] border-[--bb-forest] font-medium"
                    : "border-[--bb-cream-border] text-[--bb-warm-gray] hover:border-[--bb-forest]/50 bg-[--bb-receipt]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* ── Allergies ── */}
          <SectionLabel>Allergies &amp; restrictions</SectionLabel>

          <div
            className="flex flex-wrap gap-2 mb-2"
            role="group"
            aria-label="Allergies and restrictions"
          >
            {ALLERGY_OPTIONS.map((a) => (
              <button
                key={a.value}
                type="button"
                aria-pressed={allergies.includes(a.value)}
                onClick={() => toggleAllergy(a.value)}
                className={`font-receipt text-[11px] tracking-wider min-h-[44px] px-3 py-2.5 border rounded-full transition-all duration-150 ${
                  allergies.includes(a.value)
                    ? "bg-[--bb-error] text-white border-[--bb-error]"
                    : "border-[--bb-cream-border] text-[--bb-warm-gray] hover:border-[--bb-error-border-hover] hover:text-[--bb-error-hover] bg-[--bb-receipt]"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          {/* ── Excluded foods ── */}
          <SectionLabel>Foods to exclude</SectionLabel>

          <div className="mb-2">
            <p className="text-xs text-[--bb-warm-muted] mb-3">
              Type an ingredient and press Enter — e.g. pork, mushrooms, seafood
            </p>
            <div className="flex gap-2 max-w-sm">
              <Input
                type="text"
                aria-label="Add food to exclude"
                placeholder="Add ingredient…"
                value={dislikedInput}
                onChange={(e) => setDislikedInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addDisliked();
                  }
                }}
                className="bg-[--bb-receipt] border-[--bb-cream-border] focus-visible:ring-0 focus-visible:border-[--bb-forest] rounded-md text-sm h-9"
              />
              <button
                type="button"
                aria-label="Add to excluded foods"
                onClick={addDisliked}
                className="w-11 h-11 border border-[--bb-cream-border] hover:border-[--bb-forest] hover:text-[--bb-forest] rounded flex items-center justify-center text-[--bb-warm-gray] transition-colors shrink-0 bg-[--bb-receipt]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {disliked.length > 0 && (
              <ul
                className="flex flex-wrap gap-2 mt-3 list-none"
                aria-label="Foods being excluded"
              >
                {disliked.map((d) => (
                  <li key={d}>
                    <span className="inline-flex items-center gap-1 font-receipt text-[11px] bg-[--bb-cream-dark] text-[--bb-ink] border border-[--bb-cream-border] px-2.5 py-1 rounded-full">
                      {d}
                      <button
                        type="button"
                        aria-label={`Remove ${d} from excluded foods`}
                        onClick={() => setDisliked((prev) => prev.filter((x) => x !== d))}
                        className="hover:text-[--bb-error] transition-colors ml-0.5"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* ── Preferences ── */}
          <SectionLabel>Preferences</SectionLabel>

          <div className="flex flex-col gap-3 mb-8">
            {[
              {
                id: "fresh",
                label: "Prioritize fresh produce",
                checked: prioritizeFresh,
                onChange: (v: boolean) => {
                  setPrioritizeFresh(v);
                  if (v) setPrioritizeShelfStable(false);
                },
              },
              {
                id: "shelf",
                label: "Prioritize shelf-stable items",
                checked: prioritizeShelfStable,
                onChange: (v: boolean) => {
                  setPrioritizeShelfStable(v);
                  if (v) setPrioritizeFresh(false);
                },
              },
            ].map(({ id, label, checked, onChange }) => (
              <label key={id} className="flex items-center gap-3 cursor-pointer group">
                <div
                  className={`w-5 h-5 border rounded flex items-center justify-center shrink-0 transition-colors ${
                    checked
                      ? "bg-[--bb-forest] border-[--bb-forest]"
                      : "border-[--bb-cream-border] group-hover:border-[--bb-forest]/60 bg-[--bb-receipt]"
                  }`}
                  aria-hidden="true"
                  onClick={() => onChange(!checked)}
                >
                  {checked && (
                    <svg
                      viewBox="0 0 10 8"
                      className="w-2.5 h-2.5 fill-none stroke-current stroke-[1.5] text-[--bb-cream]"
                      aria-hidden="true"
                    >
                      <polyline points="1,4 4,7 9,1" />
                    </svg>
                  )}
                </div>
                <input
                  type="checkbox"
                  id={id}
                  checked={checked}
                  onChange={(e) => onChange(e.target.checked)}
                  className="sr-only"
                />
                <span className="text-sm text-[--bb-warm-gray] group-hover:text-[--bb-ink] transition-colors">
                  {label}
                </span>
              </label>
            ))}
          </div>

          {/* Error — role="alert" ensures screen readers announce it immediately */}
          {error && (
            <div
              role="alert"
              className="mb-6 border border-dashed border-[--bb-error-border] bg-[--bb-error-bg] text-[--bb-error-text] rounded-lg px-4 py-3 text-sm font-receipt tracking-wide"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="group w-full bg-[--bb-forest] hover:bg-[--bb-forest-hover] disabled:bg-[--bb-warm-muted] text-[--bb-cream] font-semibold text-base py-4 rounded-lg flex items-center justify-center gap-3 transition-colors duration-200"
          >
            {loading ? (
              <>
                <span
                  className="w-4 h-4 border-2 border-[--bb-cream]/30 border-t-[--bb-cream] rounded-full animate-spin"
                  aria-hidden="true"
                />
                <span className="font-receipt text-sm tracking-widest">MATCHING PRODUCTS…</span>
              </>
            ) : (
              <>
                Build my meal plan
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
