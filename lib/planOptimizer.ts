import type {
  DayPlan,
  IngredientNeed,
  MealPlan,
  MealTemplate,
  UserConstraints,
} from "@/types";
import { filterTemplates } from "./constraintParser";
import { matchIngredients } from "@/services/groceryMatcher";
import { GroceryService } from "@/services/groceryProvider";

/**
 * Scores a meal template for the user's goal.
 * Higher = better fit.
 */
function scoreTemplate(template: MealTemplate, goal: string): number {
  let score = 0;
  if (template.goal.includes(goal as MealTemplate["goal"][0])) score += 10;
  if (template.familyFriendly) score += 3;
  // Prefer higher protein for high_protein goal
  if (goal === "high_protein") score += template.roughProteinGrams / 10;
  // Prefer lower calories for weight_loss
  if (goal === "weight_loss") score -= template.roughCaloriesPerServing / 200;
  return score;
}

/**
 * Assigns meal templates to each day (breakfast, lunch, dinner) rotating
 * through available templates for variety.
 */
function buildDayPlans(templates: MealTemplate[], days: number): DayPlan[] {
  const dayPlans: DayPlan[] = [];

  // Separate by rough calorie level for meal type assignment
  const lighter = templates.filter((t) => t.roughCaloriesPerServing < 480);
  const heartier = templates.filter((t) => t.roughCaloriesPerServing >= 480);

  const breakfastPool = lighter.length > 0 ? lighter : templates;
  const lunchPool = templates;
  const dinnerPool = heartier.length > 0 ? heartier : templates;

  for (let d = 1; d <= days; d++) {
    dayPlans.push({
      day: d,
      breakfast: breakfastPool[(d - 1) % breakfastPool.length] ?? null,
      lunch: lunchPool[(d - 1 + 2) % lunchPool.length] ?? null,
      dinner: dinnerPool[(d - 1 + 1) % dinnerPool.length] ?? null,
    });
  }

  return dayPlans;
}

/**
 * Collects unique ingredients from day plans and annotates quantity.
 */
function collectIngredientNeeds(
  dayPlans: DayPlan[],
  householdSize: number
): IngredientNeed[] {
  const counts: Record<string, number> = {};

  for (const day of dayPlans) {
    for (const meal of [day.breakfast, day.lunch, day.dinner]) {
      if (!meal) continue;
      for (const ing of meal.ingredients) {
        counts[ing] = (counts[ing] || 0) + 1;
      }
    }
  }

  const servingMultiplier = Math.ceil(householdSize / 4);

  return Object.entries(counts).map(([ingredient, useCount]) => ({
    ingredient,
    category: guessCategoryFromIngredient(ingredient),
    quantityNeeded: Math.max(1, Math.ceil(useCount * servingMultiplier * 0.4)),
    notes: "",
  }));
}

function guessCategoryFromIngredient(
  ing: string
): IngredientNeed["category"] {
  const i = ing.toLowerCase();
  if (i.includes("chicken") || i.includes("turkey") || i.includes("beef") || i.includes("tuna"))
    return "protein";
  if (i.includes("rice") || i.includes("pasta") || i.includes("bread") || i.includes("tortilla") || i.includes("oat"))
    return "carb";
  if (i.includes("vegetable") || i.includes("broccoli") || i.includes("tomato"))
    return "vegetable";
  if (i.includes("banana") || i.includes("apple") || i.includes("fruit"))
    return "fruit";
  if (i.includes("milk") || i.includes("cheese") || i.includes("egg"))
    return "dairy";
  if (i.includes("oil") || i.includes("sauce") || i.includes("broth"))
    return "condiment";
  return "other";
}

/**
 * Master planning function. Returns a complete MealPlan or throws with a
 * user-friendly message if constraints are unsatisfiable.
 */
export async function buildMealPlan(
  constraints: UserConstraints,
  service: GroceryService
): Promise<MealPlan> {
  const { budget, days, householdSize, goal } = constraints;

  // 1. Filter templates
  let templates = filterTemplates(constraints);
  if (templates.length === 0) {
    throw new Error(
      "No meal templates match your restrictions. Try removing some exclusions or allergies."
    );
  }

  // 2. Score and sort templates
  templates = templates.sort((a, b) => scoreTemplate(b, goal) - scoreTemplate(a, goal));

  // 3. Build day plans
  const dayPlans = buildDayPlans(templates, days);

  // 4. Collect ingredient needs
  const ingredientNeeds = collectIngredientNeeds(dayPlans, householdSize);

  // 5. Match each ingredient to a real product
  let matched = await matchIngredients(ingredientNeeds, constraints, service);

  // 6. Calculate initial cost
  let totalCost = matched.reduce((sum, m) => sum + m.subtotal, 0);

  // 7. If over budget, iteratively drop the most expensive non-essential items
  const warnings: string[] = [];
  if (totalCost > budget) {
    const essential = ["protein", "carb"];
    const nonEssential = matched.filter((m) => !essential.includes(m.need.category));
    nonEssential.sort((a, b) => b.subtotal - a.subtotal);

    for (const item of nonEssential) {
      if (totalCost <= budget) break;
      totalCost -= item.subtotal;
      item.packagesNeeded = 0;
      item.subtotal = 0;
    }

    if (totalCost > budget) {
      warnings.push(
        `Your budget of $${budget.toFixed(2)} is tight for ${days} days and ${householdSize} people. ` +
          `Estimated cost is $${totalCost.toFixed(2)}. Consider a shorter plan, fewer people, or a higher budget.`
      );
    }
  }

  // 8. Flag unmatched ingredients
  const unmatched = matched.filter((m) => m.product === null && m.packagesNeeded > 0);
  if (unmatched.length > 0) {
    const names = unmatched.map((m) => m.need.ingredient).join(", ");
    warnings.push(`Couldn't find Walmart matches for: ${names}. Those items are excluded from your plan.`);
  }

  // Remove zero-quantity items from grocery list
  const groceryList = matched.filter((m) => m.packagesNeeded > 0);

  const finalCost = groceryList.reduce((sum, m) => sum + m.subtotal, 0);
  const costPerPersonPerDay = householdSize > 0 && days > 0
    ? finalCost / householdSize / days
    : 0;

  // 9. Calculate rough nutrition
  const allMeals = dayPlans.flatMap((d) =>
    [d.breakfast, d.lunch, d.dinner].filter(Boolean)
  ) as MealTemplate[];

  const avgCals =
    allMeals.reduce((s, m) => s + m.roughCaloriesPerServing, 0) / Math.max(allMeals.length, 1);
  const avgProtein =
    allMeals.reduce((s, m) => s + m.roughProteinGrams, 0) / Math.max(allMeals.length, 1);

  // Filter day plans to only include meals whose ingredients were matched
  const matchedIngredients = new Set(
    groceryList.map((m) => m.need.ingredient)
  );

  const groundedDayPlans = dayPlans.map((dp) => ({
    ...dp,
    breakfast: dp.breakfast && hasIngredients(dp.breakfast, matchedIngredients) ? dp.breakfast : null,
    lunch: dp.lunch && hasIngredients(dp.lunch, matchedIngredients) ? dp.lunch : null,
    dinner: dp.dinner && hasIngredients(dp.dinner, matchedIngredients) ? dp.dinner : null,
  }));

  return {
    days: groundedDayPlans,
    groceryList,
    totalCost: finalCost,
    costPerPersonPerDay,
    roughCaloriesPerDay: Math.round(avgCals * 3),
    roughProteinPerDay: Math.round(avgProtein * 3),
    isDemo: service.isDemo,
    warnings,
  };
}

function hasIngredients(template: MealTemplate, matched: Set<string>): boolean {
  // A meal is "grounded" if at least half its ingredients were matched
  const matchCount = template.ingredients.filter((i) => matched.has(i)).length;
  return matchCount >= Math.ceil(template.ingredients.length / 2);
}
