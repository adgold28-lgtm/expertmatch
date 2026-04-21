"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, RefreshCw, ArrowLeft, Info, ShoppingCart } from "lucide-react";
import type { MealPlan, UserConstraints, MatchedIngredient, DayPlan } from "@/types";

const CATEGORY_ORDER = ["protein", "carb", "vegetable", "fruit", "dairy", "condiment", "other"];
const CATEGORY_LABELS: Record<string, string> = {
  protein:   "Proteins",
  carb:      "Grains & Carbs",
  vegetable: "Vegetables",
  fruit:     "Fruits",
  dairy:     "Dairy & Eggs",
  condiment: "Sauces & Condiments",
  other:     "Other",
};

const CATEGORY_MARKS: Record<string, string> = {
  protein:   "✦",
  carb:      "◈",
  vegetable: "◉",
  fruit:     "◌",
  dairy:     "▣",
  condiment: "◆",
  other:     "·",
};

export default function ResultsPage() {
  const router = useRouter();
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [constraints, setConstraints] = useState<UserConstraints | null>(null);
  const [regenerating, setRegenerating] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("budgetbasket_plan");
    const rawC = sessionStorage.getItem("budgetbasket_constraints");
    if (!raw || !rawC) {
      router.push("/planner");
      return;
    }
    setPlan(JSON.parse(raw));
    setConstraints(JSON.parse(rawC));
  }, [router]);

  async function regenerate(modifier: "cheaper" | "more_protein" | "more_variety") {
    if (!constraints) return;
    setRegenerating(modifier);

    const c = { ...constraints };
    if (modifier === "cheaper") {
      c.goal = "cheapest";
      c.budget = constraints.budget * 0.85;
    } else if (modifier === "more_protein") {
      c.goal = "high_protein";
    } else {
      c.dislikedFoods = [];
    }

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ constraints: c }),
      });
      const data = await res.json();
      if (data.plan) {
        setPlan(data.plan);
        sessionStorage.setItem("budgetbasket_plan", JSON.stringify(data.plan));
        sessionStorage.setItem("budgetbasket_constraints", JSON.stringify(c));
      }
    } finally {
      setRegenerating(null);
    }
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-[--bb-cream] flex items-center justify-center" role="status">
        <div className="text-center space-y-3">
          <div
            className="w-6 h-6 border-2 border-[--bb-cream-border] border-t-[--bb-forest] rounded-full animate-spin mx-auto"
            aria-hidden="true"
          />
          <p className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-warm-muted]">
            Loading plan…
          </p>
        </div>
      </div>
    );
  }

  const grouped = CATEGORY_ORDER.reduce<Record<string, MatchedIngredient[]>>((acc, cat) => {
    const items = plan.groceryList.filter((m) => m.need.category === cat && m.packagesNeeded > 0);
    if (items.length > 0) acc[cat] = items;
    return acc;
  }, {});

  const budgetUsed = constraints
    ? Math.min(100, Math.round((plan.totalCost / constraints.budget) * 100))
    : 0;

  const matchedCount = plan.groceryList.filter((m) => m.product !== null && m.packagesNeeded > 0).length;
  const totalCount = plan.groceryList.filter((m) => m.packagesNeeded > 0).length;

  return (
    <div className="min-h-screen bg-[--bb-cream]">
      {/* ── Stats header — forest green, restructured away from equal 4-grid ── */}
      <header className="bg-[--bb-forest] text-[--bb-cream]">
        <div className="max-w-5xl mx-auto px-6 md:px-10">
          {/* Nav row */}
          <div className="h-14 flex items-center justify-between border-b border-[--bb-forest-border]">
            <Link href="/" className="font-display text-lg tracking-tight text-[--bb-cream]">
              BudgetBasket
            </Link>
            <Link
              href="/planner"
              className="inline-flex items-center gap-1.5 font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-forest-link] hover:text-[--bb-cream] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              New plan
            </Link>
          </div>

          {/* Primary stat — total cost dominates */}
          <div className="pt-8 pb-5">
            <div className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-forest-muted] mb-2">
              Total cost
            </div>
            <div className="font-receipt text-6xl md:text-7xl font-semibold text-[--bb-cream] leading-none tabular-nums">
              ${plan.totalCost.toFixed(2)}
            </div>
            {/* Budget progress bar */}
            <div className="mt-4 flex items-center gap-3">
              <div
                className="h-1 bg-[--bb-forest-progress] rounded-full overflow-hidden w-48 max-w-full"
                role="progressbar"
                aria-valuenow={budgetUsed}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${budgetUsed}% of budget used`}
              >
                <div
                  className="h-full bg-[--bb-amber] rounded-full transition-all duration-700"
                  style={{ width: `${budgetUsed}%` }}
                />
              </div>
              <span className="font-receipt text-[11px] text-[--bb-forest-muted] tabular-nums">
                {budgetUsed}% of ${constraints?.budget.toFixed(0)} budget
              </span>
            </div>
          </div>

          {/* Secondary stats — compact horizontal row, no equal-grid symmetry */}
          {/* Secondary stats — 2-col grid so items never orphan at 320px */}
          <div className="border-t border-[--bb-forest-border] py-4 grid grid-cols-2 gap-x-8 gap-y-3">
            <div>
              <span className="font-receipt text-xl font-semibold text-[--bb-amber] tabular-nums">
                ${plan.costPerPersonPerDay.toFixed(2)}
              </span>
              <span className="font-receipt text-[11px] text-[--bb-forest-muted] ml-2">/ person / day</span>
            </div>
            <div>
              <span className="font-receipt text-xl font-semibold text-[--bb-cream] tabular-nums">
                ~{plan.roughCaloriesPerDay}
              </span>
              <span className="font-receipt text-[11px] text-[--bb-forest-muted] ml-2">cal / day</span>
            </div>
            <div>
              <span className="font-receipt text-xl font-semibold text-[--bb-forest-protein] tabular-nums">
                ~{plan.roughProteinPerDay}g
              </span>
              <span className="font-receipt text-[11px] text-[--bb-forest-muted] ml-2">protein / day</span>
            </div>
            <div className="font-receipt text-[11px] text-[--bb-forest-muted] self-center">
              {constraints?.householdSize} people · {constraints?.days} days
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 md:px-10 py-10 space-y-10">
        {/* Demo banner */}
        {plan.isDemo && (
          <div className="flex gap-3 items-start border border-dashed border-[--bb-amber-demo-border] bg-[--bb-amber-light] rounded-lg px-4 py-3.5">
            <Info className="w-4 h-4 text-[--bb-amber] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[--bb-amber-text]">
                Demo mode — sample data
              </p>
              <p className="text-xs text-[--bb-amber-text-muted] mt-0.5 leading-relaxed">
                No Walmart credentials configured. Products are fixtures for demo only. Add{" "}
                <code className="bg-[--bb-amber-code-bg] px-1 rounded font-mono text-[11px]">
                  WALMART_CLIENT_ID
                </code>{" "}
                and{" "}
                <code className="bg-[--bb-amber-code-bg] px-1 rounded font-mono text-[11px]">
                  WALMART_CLIENT_SECRET
                </code>{" "}
                to .env.local for live data.
              </p>
            </div>
          </div>
        )}

        {/* Warnings */}
        {plan.warnings.map((w, i) => (
          <div
            key={i}
            role="alert"
            className="flex gap-3 items-start border border-dashed border-[--bb-warning-border] bg-[--bb-warning-bg] rounded-lg px-4 py-3.5"
          >
            <AlertTriangle className="w-4 h-4 text-[--bb-warning] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-[--bb-warning-text]">{w}</p>
          </div>
        ))}

        {/* ── Grocery receipt ── */}
        <div>
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl text-[--bb-ink]">Grocery list</h2>
              <p className="font-receipt text-[10px] tracking-widest uppercase text-[--bb-warm-muted] mt-1">
                {matchedCount}/{totalCount} items matched ·{" "}
                {plan.isDemo ? "Demo fixture data" : "Live Walmart products"}
              </p>
            </div>
          </div>

          {/* Receipt strip */}
          <div className="relative">
            <div className="absolute inset-0 translate-y-2 translate-x-2 bg-[--bb-cream-border] rounded-sm" aria-hidden="true" />

            <div className="relative bg-[--bb-receipt] border border-[--bb-cream-border] rounded-sm overflow-hidden">
              {/* Receipt header */}
              <div className="text-center py-5 px-6 border-b border-dashed border-[--bb-cream-border] bg-[--bb-cream-dark]">
                <div className="font-receipt text-[11px] tracking-[0.4em] uppercase text-[--bb-warm-gray]">
                  ✦ BudgetBasket ✦
                </div>
                <div className="font-receipt text-[10px] text-[--bb-warm-muted] mt-1">
                  {constraints?.days} DAYS · {constraints?.householdSize} PEOPLE
                </div>
              </div>

              {/* Category groups */}
              {Object.entries(grouped).map(([cat, items], groupIdx) => (
                <div key={cat}>
                  <div
                    className={`px-6 py-2 flex items-center gap-2 bg-[--bb-cream-dark] ${
                      groupIdx > 0 ? "border-t border-dashed border-[--bb-cream-border]" : ""
                    }`}
                  >
                    <span className="font-receipt text-[--bb-warm-muted] text-xs" aria-hidden="true">
                      {CATEGORY_MARKS[cat]}
                    </span>
                    <span className="font-receipt text-[10px] tracking-[0.25em] uppercase text-[--bb-warm-gray]">
                      {CATEGORY_LABELS[cat]}
                    </span>
                  </div>

                  {items.map((item, i) => (
                    <div
                      key={i}
                      className="px-6 py-3 flex items-center gap-4 border-t border-[--bb-row-border] hover:bg-[--bb-cream-dark]/40 transition-colors"
                    >
                      {/* Thumbnail — next/image with lazy loading */}
                      <div className="w-9 h-9 bg-[--bb-cream-dark] rounded flex items-center justify-center shrink-0 border border-[--bb-cream-border]">
                        {item.product?.image ? (
                          <Image
                            src={item.product.image}
                            alt={item.product.title}
                            width={28}
                            height={28}
                            className="object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <ShoppingCart className="w-3.5 h-3.5 text-[--bb-cream-border]" aria-hidden="true" />
                        )}
                      </div>

                      {/* Item info */}
                      <div className="flex-1 min-w-0">
                        {item.product ? (
                          <>
                            <div className="text-sm text-[--bb-ink] leading-snug truncate font-medium">
                              {item.product.title}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-receipt text-[10px] text-[--bb-warm-muted]">
                                {item.product.packageSize}
                              </span>
                              {item.product.confidence < 0.85 && (
                                <span className="font-receipt text-[10px] text-[--bb-amber] bg-[--bb-amber-light] border border-[--bb-amber-border] px-1.5 py-0.5 rounded-full">
                                  approx
                                </span>
                              )}
                              {plan.isDemo && (
                                <span className="font-receipt text-[10px] text-[--bb-amber] bg-[--bb-amber-light] border border-[--bb-amber-border] px-1.5 py-0.5 rounded-full">
                                  demo
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-sm text-[--bb-warm-muted] italic">
                              {item.need.ingredient}
                            </div>
                            <div className="font-receipt text-[10px] text-[--bb-no-match] mt-0.5">
                              NO CONFIDENT WALMART MATCH
                            </div>
                          </>
                        )}
                      </div>

                      {/* Price — monospace, forest green */}
                      <div className="text-right shrink-0">
                        <div className="font-receipt text-sm font-semibold text-[--bb-forest] tabular-nums">
                          {item.product ? `$${item.product.price.toFixed(2)}` : "—"}
                        </div>
                        <div className="font-receipt text-[10px] text-[--bb-warm-muted] tabular-nums">
                          ×{item.packagesNeeded} = ${item.subtotal.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

              {/* Total bar */}
              <div className="border-t-2 border-dashed border-[--bb-cream-border] mx-6" />
              <div className="px-6 py-5 flex items-baseline justify-between bg-[--bb-cream-dark]">
                <div>
                  <div className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-warm-gray]">
                    ESTIMATED TOTAL
                  </div>
                  <div className="font-receipt text-[10px] text-[--bb-warm-muted] mt-0.5">
                    {constraints?.householdSize} people · {constraints?.days} days
                  </div>
                </div>
                <div className="font-receipt text-3xl font-semibold text-[--bb-forest] tabular-nums">
                  ${plan.totalCost.toFixed(2)}
                </div>
              </div>

              {/* Per-person line */}
              <div className="border-t border-dashed border-[--bb-cream-border] px-6 py-3 flex justify-between items-center bg-[--bb-receipt]">
                <span className="font-receipt text-[10px] tracking-widest uppercase text-[--bb-warm-muted]">
                  Per person / day
                </span>
                <span className="font-receipt text-sm font-medium text-[--bb-amber] tabular-nums">
                  ${plan.costPerPersonPerDay.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Meal plan ── */}
        <div>
          <h2 className="font-display text-2xl text-[--bb-ink] mb-1">
            {constraints?.days}-day meal plan
          </h2>
          <p className="font-receipt text-[10px] tracking-[0.2em] uppercase text-[--bb-warm-muted] mb-6">
            Meals shown only where ingredients were matched
          </p>

          <div className="space-y-2">
            {plan.days.map((day: DayPlan) => (
              <div
                key={day.day}
                className="bg-[--bb-receipt] border border-[--bb-cream-border] rounded-sm overflow-hidden"
              >
                <div className="px-5 py-2 border-b border-dashed border-[--bb-cream-border] bg-[--bb-cream-dark]">
                  <span className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-warm-gray]">
                    Day {day.day}
                  </span>
                </div>

                {/*
                  Mobile: stack meals vertically (grid-cols-1).
                  sm+: horizontal 3-column layout with dividers.
                  Each cell includes its meal-type label, so vertical stacking reads fine.
                */}
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[--bb-cream-border]">
                  {[
                    { label: "Breakfast", meal: day.breakfast },
                    { label: "Lunch",     meal: day.lunch     },
                    { label: "Dinner",    meal: day.dinner    },
                  ].map(({ label, meal }) => (
                    <div key={label} className="px-4 py-3.5">
                      <div className="font-receipt text-[10px] tracking-[0.2em] uppercase text-[--bb-warm-muted] mb-2">
                        {label}
                      </div>
                      {meal ? (
                        <>
                          <div className="text-sm font-medium text-[--bb-ink] leading-snug">
                            {meal.name}
                          </div>
                          <div className="font-receipt text-[10px] text-[--bb-warm-muted] mt-1 tabular-nums">
                            ~{meal.roughCaloriesPerServing} cal · ~{meal.roughProteinGrams}g
                          </div>
                        </>
                      ) : (
                        <div className="font-receipt text-[10px] text-[--bb-cream-border] uppercase tracking-widest">
                          —
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Adjust plan ── */}
        <div className="border-t border-dashed border-[--bb-cream-border] pt-8">
          <h3 className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-warm-gray] mb-1">
            Adjust this plan
          </h3>
          <p className="text-xs text-[--bb-warm-muted] mb-4">Regenerate with a different priority.</p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Cheaper option", mod: "cheaper"      as const },
              { label: "More protein",   mod: "more_protein" as const },
              { label: "More variety",   mod: "more_variety" as const },
            ].map(({ label, mod }) => (
              <button
                key={mod}
                onClick={() => regenerate(mod)}
                disabled={regenerating !== null}
                className="inline-flex items-center gap-2 font-receipt text-[11px] tracking-wider min-h-[44px] border border-[--bb-cream-border] text-[--bb-warm-gray] hover:border-[--bb-forest] hover:text-[--bb-forest] disabled:opacity-40 px-4 rounded transition-colors bg-[--bb-receipt]"
              >
                {regenerating === mod ? (
                  <>
                    <span
                      className="w-3 h-3 border border-[--bb-warm-muted] border-t-[--bb-forest] rounded-full animate-spin"
                      aria-hidden="true"
                    />
                    Updating…
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    {label}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        <p className="font-receipt text-[10px] tracking-wide text-[--bb-warm-muted] pb-4">
          Nutrition estimates are approximate and based on average serving sizes.
        </p>
      </div>
    </div>
  );
}
