import type { IngredientNeed, MatchedIngredient, UserConstraints } from "@/types";
import { GroceryService } from "./groceryProvider";
import { INGREDIENT_TO_QUERY } from "@/lib/mealTemplates";

/**
 * Matches a list of ingredient needs to real provider products.
 * Returns MatchedIngredient[] where product=null means no confident match was found.
 * NEVER invents product data — null is the correct fallback.
 */
export async function matchIngredients(
  needs: IngredientNeed[],
  constraints: UserConstraints,
  service: GroceryService
): Promise<MatchedIngredient[]> {
  const { allergies, dislikedFoods, prioritizeFresh, prioritizeShelfStable, zipCode } =
    constraints;

  const excludeKeywords: string[] = [
    ...dislikedFoods,
    ...allergies.map(allergyToKeyword),
  ].filter(Boolean);

  const results: MatchedIngredient[] = [];

  for (const need of needs) {
    const query = INGREDIENT_TO_QUERY[need.ingredient] ?? need.ingredient;

    const product = await service.getBestMatch(
      query,
      {
        excludeKeywords,
        preferFresh: prioritizeFresh,
        preferShelfStable: prioritizeShelfStable,
      },
      zipCode
    );

    const subtotal = product ? product.price * need.quantityNeeded : 0;

    results.push({
      need,
      product,
      packagesNeeded: need.quantityNeeded,
      subtotal,
    });
  }

  return results;
}

function allergyToKeyword(allergy: string): string {
  const map: Record<string, string> = {
    dairy: "dairy",
    eggs: "egg",
    peanuts: "peanut",
    tree_nuts: "nut",
    soy: "soy",
    gluten: "wheat",
    shellfish: "shrimp",
  };
  return map[allergy] ?? allergy;
}
