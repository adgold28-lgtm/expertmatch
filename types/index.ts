// Core internal product type — ALL displayed products must conform to this.
// Never display a product not returned by a provider through this type.
export interface Product {
  id: string;
  title: string;
  brand: string;
  price: number;          // USD
  image: string | null;
  packageSize: string;    // e.g. "5 lb bag", "12 oz"
  unit: string;           // e.g. "each", "lb", "oz"
  inStock: boolean;
  source: "walmart_api" | "scraping" | "demo";
  confidence: number;     // 0–1 — how confident we are this matches the query
  raw?: unknown;          // original provider response for debugging
}

export interface IngredientNeed {
  ingredient: string;     // e.g. "chicken thighs"
  category: "protein" | "carb" | "vegetable" | "fruit" | "dairy" | "condiment" | "other";
  quantityNeeded: number; // how many packages needed
  notes: string;          // e.g. "frozen ok, boneless preferred"
}

export interface MatchedIngredient {
  need: IngredientNeed;
  product: Product | null;  // null = no match found
  packagesNeeded: number;
  subtotal: number;
}

export interface MealTemplate {
  id: string;
  name: string;
  ingredients: string[];  // ingredient keys that must be matched
  goal: MealGoal[];
  cookingLevel: CookingLevel[];
  excludeIfAllergy: Allergy[];
  excludeIfDisliked: string[];  // partial-match keywords
  roughCaloriesPerServing: number;
  roughProteinGrams: number;
  familyFriendly: boolean;
}

export interface DayPlan {
  day: number;
  breakfast: MealTemplate | null;
  lunch: MealTemplate | null;
  dinner: MealTemplate | null;
}

export interface MealPlan {
  days: DayPlan[];
  groceryList: MatchedIngredient[];
  totalCost: number;
  costPerPersonPerDay: number;
  roughCaloriesPerDay: number;
  roughProteinPerDay: number;
  isDemo: boolean;
  warnings: string[];
}

export type MealGoal = "cheapest" | "high_protein" | "balanced" | "weight_loss";
export type Allergy = "dairy" | "eggs" | "peanuts" | "tree_nuts" | "soy" | "gluten" | "shellfish";
export type CookingLevel = "very_basic" | "moderate" | "flexible";

export interface UserConstraints {
  budget: number;
  householdSize: number;
  days: number;
  goal: MealGoal;
  allergies: Allergy[];
  dislikedFoods: string[];
  cookingLevel: CookingLevel;
  zipCode: string;
  prioritizeFresh: boolean;
  prioritizeShelfStable: boolean;
}

export interface PlanRequest {
  constraints: UserConstraints;
}

export interface PlanResponse {
  plan: MealPlan | null;
  error: string | null;
}

export interface GroceryProviderInterface {
  searchProducts(query: string, zipCode: string): Promise<Product[]>;
  getBestMatch(query: string, filters: MatchFilters, zipCode: string): Promise<Product | null>;
}

export interface MatchFilters {
  maxPrice?: number;
  excludeKeywords?: string[];
  preferFresh?: boolean;
  preferShelfStable?: boolean;
}
