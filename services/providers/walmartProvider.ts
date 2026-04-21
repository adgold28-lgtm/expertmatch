import type { GroceryProviderInterface, MatchFilters, Product } from "@/types";

/**
 * Walmart API Provider
 *
 * TODO: When you have official Walmart Affiliate API credentials, replace the
 * fetch calls below with the real Walmart Open API endpoints.
 *
 * Walmart Open API docs: https://developer.walmart.com/
 * Required env vars:
 *   WALMART_CLIENT_ID      — your Walmart API client ID
 *   WALMART_CLIENT_SECRET  — your Walmart API client secret
 *   WALMART_API_BASE_URL   — e.g. https://developer.api.walmart.com/api-proxy/service
 *
 * Response normalization: map Walmart's item schema to the internal Product type
 * in normalizeWalmartItem() below. The `raw` field should store the original
 * Walmart response object for debugging.
 */
export class WalmartProvider implements GroceryProviderInterface {
  private baseUrl: string;
  private clientId: string;
  private clientSecret: string;

  constructor() {
    this.baseUrl = process.env.WALMART_API_BASE_URL ?? "";
    this.clientId = process.env.WALMART_CLIENT_ID ?? "";
    this.clientSecret = process.env.WALMART_CLIENT_SECRET ?? "";
  }

  isConfigured(): boolean {
    return Boolean(this.baseUrl && this.clientId && this.clientSecret);
  }

  async searchProducts(_query: string, _zipCode: string): Promise<Product[]> {
    // TODO: Implement OAuth token fetch, then call Walmart Item Search API.
    // Example endpoint: GET /v3/items/search?query={query}&numItems=10
    // Headers: Authorization: Bearer {token}, WM_CONSUMER.ID: {clientId}
    throw new Error("WalmartProvider.searchProducts not yet implemented. Configure credentials.");
  }

  async getBestMatch(
    _query: string,
    _filters: MatchFilters,
    _zipCode: string
  ): Promise<Product | null> {
    // TODO: Call searchProducts and apply filters using normalizeWalmartItem()
    throw new Error("WalmartProvider.getBestMatch not yet implemented. Configure credentials.");
  }

  // TODO: Map Walmart's raw item object to internal Product type.
  // Walmart items typically have: itemId, name, salePrice, thumbnailImage,
  // shortDescription, categoryPath, stock ("Available" / "Not available")
  private normalizeWalmartItem(raw: Record<string, unknown>): Product {
    return {
      id: String(raw["itemId"] ?? ""),
      title: String(raw["name"] ?? ""),
      brand: String(raw["brandName"] ?? ""),
      price: Number(raw["salePrice"] ?? 0),
      image: (raw["thumbnailImage"] as string) ?? null,
      packageSize: String(raw["shortDescription"] ?? ""),
      unit: "each",
      inStock: raw["stock"] === "Available",
      source: "walmart_api",
      confidence: 0.9,
      raw,
    };
  }
}
