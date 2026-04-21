import type { GroceryProviderInterface, MatchFilters, Product } from "@/types";
import demoProducts from "@/data/fixtures/demoProducts.json";

const products = demoProducts as Product[];

/**
 * Demo provider — returns fixture data for development/preview when no real
 * API credentials are configured. All returned products have source="demo".
 * NEVER mix demo data silently into a real-mode result set.
 */
export class DemoProvider implements GroceryProviderInterface {
  async searchProducts(query: string, _zipCode: string): Promise<Product[]> {
    const q = query.toLowerCase();
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }

  async getBestMatch(
    query: string,
    filters: MatchFilters,
    zipCode: string
  ): Promise<Product | null> {
    const results = await this.searchProducts(query, zipCode);
    if (results.length === 0) return null;

    // Apply price filter
    const filtered = filters.maxPrice
      ? results.filter((p) => p.price <= filters.maxPrice!)
      : results;

    if (filtered.length === 0) return null;

    // Apply keyword exclusions
    const excluded = filters.excludeKeywords || [];
    const safe = filtered.filter(
      (p) =>
        !excluded.some((kw) =>
          p.title.toLowerCase().includes(kw.toLowerCase())
        )
    );

    const pool = safe.length > 0 ? safe : filtered;

    // Prefer fresh or shelf-stable if requested
    // (demo products don't have explicit flags, so we just return highest confidence)
    return pool.sort((a, b) => b.confidence - a.confidence)[0] ?? null;
  }
}
