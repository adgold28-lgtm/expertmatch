import type { GroceryProviderInterface, MatchFilters, Product } from "@/types";
import { ScrapingFallbackProvider } from "./providers/scrapingFallbackProvider";
import { DemoProvider } from "./providers/demoProvider";

/**
 * Unified GroceryService — provider priority:
 *   1. ScrapingFallbackProvider  (if SCRAPINGBEE_API_KEY is set)
 *   2. DemoProvider              (fixture data, always available)
 *
 * The Walmart official API is not used (no credentials available).
 * isDemo is true only when running on fixture data so the UI can flag it.
 */
export class GroceryService implements GroceryProviderInterface {
  private provider: GroceryProviderInterface;
  public isDemo: boolean;

  constructor() {
    const scraping = new ScrapingFallbackProvider();

    if (scraping.isConfigured()) {
      this.provider = scraping;
      this.isDemo = false;
    } else {
      this.provider = new DemoProvider();
      this.isDemo = true;
    }
  }

  async searchProducts(query: string, zipCode: string): Promise<Product[]> {
    return this.provider.searchProducts(query, zipCode);
  }

  async getBestMatch(
    query: string,
    filters: MatchFilters,
    zipCode: string
  ): Promise<Product | null> {
    return this.provider.getBestMatch(query, filters, zipCode);
  }
}
