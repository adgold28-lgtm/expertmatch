import type { MealTemplate, UserConstraints } from "@/types";
import { MEAL_TEMPLATES } from "./mealTemplates";

/**
 * Filters the full template library down to only templates that
 * satisfy the user's allergy, exclusion, goal, and cooking constraints.
 */
export function filterTemplates(constraints: UserConstraints): MealTemplate[] {
  const { allergies, dislikedFoods, goal, cookingLevel } = constraints;

  const dislikedLower = dislikedFoods.map((d) => d.toLowerCase().trim());

  return MEAL_TEMPLATES.filter((template) => {
    // Drop if any allergy matches
    if (template.excludeIfAllergy.some((a) => allergies.includes(a))) return false;

    // Drop if any disliked keyword appears in template exclusions or ingredient list
    const templateText = [
      ...template.excludeIfDisliked,
      ...template.ingredients,
      template.name,
    ]
      .join(" ")
      .toLowerCase();

    if (dislikedLower.some((d) => d.length > 0 && templateText.includes(d))) return false;

    // Must support the chosen goal
    if (!template.goal.includes(goal)) return false;

    // Must support cooking level (flexible accepts all)
    if (!template.cookingLevel.includes(cookingLevel)) return false;

    return true;
  });
}

/**
 * Derives unique ingredient needs from a set of templates for N days and H household members.
 * Returns a deduplicated list with quantities scaled to size and days.
 */
export function deriveIngredientNeeds(
  selectedTemplates: MealTemplate[],
  days: number,
  householdSize: number
): { ingredient: string; quantityPackages: number }[] {
  // Count how many times each ingredient appears across the meal plan
  const ingredientCount: Record<string, number> = {};

  for (const template of selectedTemplates) {
    for (const ing of template.ingredients) {
      ingredientCount[ing] = (ingredientCount[ing] || 0) + 1;
    }
  }

  // Rough package scaling: 1 package assumed to serve ~4 people for 1 meal.
  // Scale up linearly for household size.
  const servingMultiplier = Math.ceil(householdSize / 4);

  return Object.entries(ingredientCount).map(([ingredient, count]) => ({
    ingredient,
    quantityPackages: Math.max(1, Math.ceil(count * servingMultiplier)),
  }));
}
