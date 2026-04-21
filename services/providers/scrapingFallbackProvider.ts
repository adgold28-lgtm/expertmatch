import type { GroceryProviderInterface, MatchFilters, Product } from "@/types";

// Raw shape of a Walmart search result item inside __NEXT_DATA__
interface WalmartRawItem {
  id?: string;
  usItemId?: string;
  name?: string;
  brand?: string;
  shortDescription?: string;
  priceInfo?: {
    currentPrice?: { price: number; priceString?: string };
  };
  imageInfo?: { thumbnailUrl?: string };
  availabilityStatusDisplayValue?: string;
}

/**
 * ScrapingBee-backed Walmart provider.
 *
 * How it works:
 *   1. Calls ScrapingBee to fetch https://www.walmart.com/search?q={query}
 *   2. Walmart is a Next.js app — product data is server-rendered inside
 *      a <script id="__NEXT_DATA__"> tag, so JS rendering is NOT needed
 *      (render_js=false → 1 credit/call instead of 5).
 *   3. Parses the JSON blob, normalises items to the internal Product type.
 *   4. Per-instance in-memory cache prevents duplicate calls for the same
 *      ingredient within a single plan generation.
 *
 * Required env var: SCRAPINGBEE_API_KEY
 *
 * If Walmart ever moves search results to pure client-side rendering, flip
 * RENDER_JS to true below (costs 5× more credits but handles hydrated pages).
 */
const RENDER_JS = false;

export class ScrapingFallbackProvider implements GroceryProviderInterface {
  private apiKey: string;
  // Lives only for the lifetime of one GroceryService instance (one plan request)
  private cache = new Map<string, Product[]>();

  constructor() {
    this.apiKey = process.env.SCRAPINGBEE_API_KEY ?? "";
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async searchProducts(query: string, _zipCode: string): Promise<Product[]> {
    const key = query.toLowerCase().trim();
    if (this.cache.has(key)) return this.cache.get(key)!;

    const walmartUrl =
      `https://www.walmart.com/search?q=${encodeURIComponent(query)}&affinityOverride=default`;

    const params = new URLSearchParams({
      api_key: this.apiKey,
      url: walmartUrl,
      render_js: String(RENDER_JS),
      country_code: "us",
    });

    let html: string;
    try {
      const res = await fetch(`https://app.scrapingbee.com/api/v1/?${params}`, {
        headers: { Accept: "text/html" },
        // Server Actions / Route Handlers run on Node 18+ which has native fetch
      });

      // Use generic messages — provider name and status codes are logged server-side only
      if (res.status === 401) { console.error("[scraping] provider auth failed (401)"); return []; }
      if (res.status === 422) { console.error("[scraping] provider credit limit reached (422)"); return []; }
      if (!res.ok) { console.error(`[scraping] provider error status=${res.status}`); return []; }

      html = await res.text();
    } catch (err) {
      console.error("[ScrapingBee] fetch failed:", err);
      return [];
    }

    const products = this.parseWalmartHtml(html, query);
    this.cache.set(key, products);
    return products;
  }

  async getBestMatch(
    query: string,
    filters: MatchFilters,
    zipCode: string
  ): Promise<Product | null> {
    const results = await this.searchProducts(query, zipCode);
    if (results.length === 0) return null;

    // Apply keyword exclusions — but don't return null if all are excluded;
    // fall back to the full set so we always surface something.
    const excluded = filters.excludeKeywords ?? [];
    let pool = excluded.length
      ? results.filter(
          (p) =>
            !excluded.some((kw) =>
              p.title.toLowerCase().includes(kw.toLowerCase())
            )
        )
      : results;
    if (pool.length === 0) pool = results;

    // Apply price cap if given
    if (filters.maxPrice) {
      const priceFiltered = pool.filter((p) => p.price <= filters.maxPrice!);
      if (priceFiltered.length > 0) pool = priceFiltered;
    }

    // Sort by composite score: confidence + affordability + in-stock
    return pool.sort(
      (a, b) => this.score(b, filters) - this.score(a, filters)
    )[0] ?? null;
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private score(p: Product, _filters: MatchFilters): number {
    let s = p.confidence;
    // Favour lower price (normalised against a $20 ceiling)
    s += Math.max(0, 1 - p.price / 20) * 0.25;
    if (p.inStock) s += 0.15;
    return s;
  }

  private parseWalmartHtml(html: string, query: string): Product[] {
    // Extract the __NEXT_DATA__ JSON block embedded by Walmart's Next.js SSR
    const match = html.match(
      /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/
    );
    if (!match?.[1]) {
      console.warn("[ScrapingBee] __NEXT_DATA__ not found — page may have changed structure or returned a bot-check page.");
      return [];
    }

    let data: unknown;
    try {
      data = JSON.parse(match[1]);
    } catch {
      console.warn("[ScrapingBee] Failed to JSON.parse __NEXT_DATA__.");
      return [];
    }

    // Walmart nests items inside itemStacks; try two known paths
    const itemStacks: Array<{ items?: WalmartRawItem[] }> =
      (data as Record<string, unknown> & {
        props?: { pageProps?: {
          initialData?: {
            searchResult?: { itemStacks?: Array<{ items?: WalmartRawItem[] }> };
            data?: { searchResult?: { itemStacks?: Array<{ items?: WalmartRawItem[] }> } };
          };
        } };
      })?.props?.pageProps?.initialData?.searchResult?.itemStacks ??
      (data as Record<string, unknown> & {
        props?: { pageProps?: {
          initialData?: {
            data?: { searchResult?: { itemStacks?: Array<{ items?: WalmartRawItem[] }> } };
          };
        } };
      })?.props?.pageProps?.initialData?.data?.searchResult?.itemStacks ??
      [];

    const items: WalmartRawItem[] = itemStacks.flatMap(
      (stack) => stack.items ?? []
    );

    if (items.length === 0) {
      console.warn("[ScrapingBee] itemStacks found but contained no items.");
    }

    return items
      .filter((item) => (item.priceInfo?.currentPrice?.price ?? 0) > 0)
      .slice(0, 10)
      .map((item) => this.normalise(item, query));
  }

  private normalise(item: WalmartRawItem, query: string): Product {
    const title = item.name ?? "";
    const price = item.priceInfo?.currentPrice?.price ?? 0;

    // Confidence = fraction of query words that appear in the product title
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const titleLow = title.toLowerCase();
    const hits = words.filter((w) => titleLow.includes(w)).length;
    // Floor at 0.55 — if Walmart returned it for this query it's at least relevant
    const confidence = Math.max(0.55, hits / Math.max(words.length, 1));

    return {
      id: item.usItemId ?? item.id ?? crypto.randomUUID(),
      title,
      brand: item.brand ?? "",
      price,
      image: item.imageInfo?.thumbnailUrl ?? null,
      packageSize: item.shortDescription ?? "",
      unit: "each",
      inStock:
        item.availabilityStatusDisplayValue?.toLowerCase().includes("in stock") ?? true,
      source: "scraping",
      confidence,
      raw: item,
    };
  }
}
