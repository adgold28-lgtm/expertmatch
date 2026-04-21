import { NextRequest, NextResponse } from "next/server";
import type { PlanRequest, PlanResponse, UserConstraints } from "@/types";
import { buildMealPlan } from "@/lib/planOptimizer";
import { GroceryService } from "@/services/groceryProvider";

// ─── Rate limiter ─────────────────────────────────────────────────────────────
// In-memory per-IP limiting. Effective on Vercel Fluid Compute (instances are
// reused across requests). For multi-region production, swap for Vercel KV.

const RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW = 60_000; // 1 minute

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();

  // Prune stale entries to prevent unbounded memory growth
  if (rateLimitMap.size > 5000) {
    for (const [key, entry] of rateLimitMap) {
      if (now > entry.resetAt) rateLimitMap.delete(key);
    }
  }

  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, retryAfter: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count++;
  return { allowed: true, retryAfter: 0 };
}

// ─── Input validation ─────────────────────────────────────────────────────────

const VALID_GOALS = new Set(["cheapest", "high_protein", "balanced", "weight_loss"]);
const VALID_ALLERGIES = new Set(["dairy", "eggs", "peanuts", "tree_nuts", "soy", "gluten", "shellfish"]);
const VALID_COOKING = new Set(["very_basic", "moderate", "flexible"]);
const VALID_DAYS = new Set([3, 5, 7, 10, 14]);
const ZIP_RE = /^\d{5}(-\d{4})?$/;

function validateAndSanitize(raw: unknown): UserConstraints | string {
  if (!raw || typeof raw !== "object") return "Invalid request body.";
  const c = raw as Record<string, unknown>;

  const budget = Number(c.budget);
  if (!isFinite(budget) || budget < 10 || budget > 10_000)
    return "Budget must be between $10 and $10,000.";

  const householdSize = Number(c.householdSize);
  if (!Number.isInteger(householdSize) || householdSize < 1 || householdSize > 12)
    return "Household size must be between 1 and 12.";

  const days = Number(c.days);
  if (!VALID_DAYS.has(days)) return "Days must be one of: 3, 5, 7, 10, 14.";

  const goal = String(c.goal ?? "");
  if (!VALID_GOALS.has(goal)) return "Invalid meal goal.";

  const cookingLevel = String(c.cookingLevel ?? "");
  if (!VALID_COOKING.has(cookingLevel)) return "Invalid cooking level.";

  // Allowlist-filter allergies — silently drop unknown values
  const allergies = (Array.isArray(c.allergies) ? c.allergies : [])
    .map((a) => String(a))
    .filter((a) => VALID_ALLERGIES.has(a)) as UserConstraints["allergies"];

  // Cap free-text disliked foods: max 20 items, 50 chars each
  const dislikedFoods = (Array.isArray(c.dislikedFoods) ? c.dislikedFoods : [])
    .slice(0, 20)
    .map((d) => String(d).trim().slice(0, 50))
    .filter(Boolean);

  // Accept valid US ZIP or fall back silently
  const zipCode = ZIP_RE.test(String(c.zipCode ?? "")) ? String(c.zipCode) : "00000";

  return {
    budget,
    householdSize,
    days,
    goal: goal as UserConstraints["goal"],
    allergies,
    dislikedFoods,
    cookingLevel: cookingLevel as UserConstraints["cookingLevel"],
    zipCode,
    prioritizeFresh: Boolean(c.prioritizeFresh),
    prioritizeShelfStable: Boolean(c.prioritizeShelfStable),
  };
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse<PlanResponse>> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const { allowed, retryAfter } = checkRateLimit(ip);

  if (!allowed) {
    console.warn(`[plan] rate limit hit ip=${ip}`);
    return NextResponse.json(
      { plan: null, error: `Too many requests. Please wait ${retryAfter} seconds.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  const start = Date.now();
  try {
    const body: PlanRequest = await req.json();
    const constraints = validateAndSanitize(body.constraints);

    if (typeof constraints === "string") {
      console.warn(`[plan] validation failed ip=${ip} reason="${constraints}"`);
      return NextResponse.json({ plan: null, error: constraints }, { status: 400 });
    }

    const service = new GroceryService();
    const plan = await buildMealPlan(constraints, service);

    console.log(
      `[plan] ok ip=${ip} demo=${plan.isDemo} items=${plan.groceryList.length}` +
      ` total=$${plan.totalCost.toFixed(2)} ms=${Date.now() - start}`
    );

    return NextResponse.json({ plan, error: null });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    // Log full detail server-side for debugging via Vercel function logs
    console.error(`[plan] error ip=${ip} ms=${Date.now() - start} detail="${detail}"`);

    // Never expose provider names, HTTP status codes, or internal paths to clients
    const isUserFacing =
      err instanceof Error &&
      !detail.toLowerCase().includes("scrapingbee") &&
      !detail.toLowerCase().includes("provider") &&
      !detail.toLowerCase().includes("http");

    const clientMessage = isUserFacing
      ? detail
      : "Something went wrong building your plan. Please try again.";

    return NextResponse.json({ plan: null, error: clientMessage }, { status: 500 });
  }
}
