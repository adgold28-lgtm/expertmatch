import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

// Receipt-style preview — thermal paper with tear perforations.
// Entire component is decorative (aria-hidden at root).
function ReceiptPreview() {
  const items: [string, string, string][] = [
    ["Chicken Thighs 5lb", "×2", "$13.96"],
    ["Long Grain White Rice", "×1", "$4.27"],
    ["Frozen Mixed Veg", "×3", "$4.44"],
    ["Large Eggs 12ct", "×1", "$3.48"],
    ["Ground Turkey + Pasta", "×1", "$7.26"],
    ["Quick Oats + PB", "×1", "$6.76"],
  ];

  return (
    <div className="relative w-full max-w-[300px] mx-auto md:mx-0" aria-hidden="true">
      {/* Offset shadow strip */}
      <div className="absolute inset-0 translate-y-2 translate-x-2 bg-[--bb-cream-border] rounded-sm" />

      <div className="relative bg-[--bb-receipt] border border-[--bb-cream-border] rounded-sm overflow-hidden">
        {/* Top perforation — decorative only */}
        <div
          className="flex items-center h-4 px-2 overflow-hidden border-b border-dashed border-[--bb-cream-border]"
          aria-hidden="true"
        >
          {Array.from({ length: 26 }).map((_, i) => (
            <div key={i} className="flex-1 flex justify-center">
              <div className="w-1 h-1 rounded-full bg-[--bb-cream]" />
            </div>
          ))}
        </div>

        {/* Store header */}
        <div className="text-center py-4 px-5 border-b border-dashed border-[--bb-cream-border]">
          <div className="font-receipt text-[11px] tracking-[0.4em] uppercase text-[--bb-warm-gray] mb-0.5">
            ✦ BudgetBasket ✦
          </div>
          <div className="font-receipt text-[10px] text-[--bb-warm-muted] mt-1">
            7 DAYS · 4 PEOPLE · DEMO PLAN
          </div>
        </div>

        {/* Line items */}
        <div className="px-5 py-4 space-y-2">
          {items.map(([item, qty, price]) => (
            <div key={item} className="grid grid-cols-[1fr_auto_auto] gap-3 items-baseline">
              <span className="font-receipt text-[11px] text-[--bb-ink] truncate leading-relaxed">
                {item}
              </span>
              <span className="font-receipt text-[10px] text-[--bb-warm-gray]">{qty}</span>
              <span className="font-receipt text-[11px] font-medium text-[--bb-forest]">{price}</span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="px-5 pb-4">
          <div className="border-t border-dashed border-[--bb-cream-border] pt-3 space-y-1.5">
            <div className="flex justify-between items-baseline">
              <span className="font-receipt text-[10px] tracking-widest text-[--bb-warm-gray]">SUBTOTAL</span>
              <span className="font-receipt text-[10px] text-[--bb-ink]">$40.17</span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="font-receipt text-[10px] tracking-widest text-[--bb-warm-gray]">OTHER ITEMS</span>
              <span className="font-receipt text-[10px] text-[--bb-ink]">$49.25</span>
            </div>
            <div className="border-t border-[--bb-cream-border] pt-2.5 flex justify-between items-baseline">
              <span className="font-receipt text-xs font-semibold tracking-[0.2em] text-[--bb-ink]">TOTAL</span>
              <span className="font-receipt text-2xl font-semibold text-[--bb-forest]">$89.42</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-[--bb-cream-dark] border-t border-dashed border-[--bb-cream-border] px-5 py-3.5 text-center space-y-0.5">
          <div className="font-receipt text-[10px] tracking-widest text-[--bb-warm-gray]">$3.19 PER PERSON / DAY</div>
          <div className="font-receipt text-[10px] text-[--bb-warm-muted]">REAL WALMART PRODUCTS</div>
        </div>

        {/* Bottom perforation — decorative only */}
        <div
          className="flex items-center h-4 px-2 overflow-hidden border-t border-dashed border-[--bb-cream-border]"
          aria-hidden="true"
        >
          {Array.from({ length: 26 }).map((_, i) => (
            <div key={i} className="flex-1 flex justify-center">
              <div className="w-1 h-1 rounded-full bg-[--bb-cream]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[--bb-cream]">
      {/* Nav */}
      <nav className="border-b border-[--bb-cream-border] bg-[--bb-cream]/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 md:px-10 h-14 flex items-center justify-between">
          <span className="font-display text-lg text-[--bb-ink] tracking-tight">BudgetBasket</span>
          <Link
            href="/planner"
            className="group text-sm font-medium text-[--bb-warm-gray] hover:text-[--bb-ink] transition-colors link-underline"
          >
            Build my plan
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 md:px-10 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="flex flex-col md:flex-row md:items-center gap-16 md:gap-24">
          {/* Left: headline + CTA */}
          <div className="flex-1 animate-rise">
            <div className="flex items-center gap-2.5 mb-8">
              <span className="block w-1.5 h-1.5 rounded-full bg-[--bb-forest] shrink-0" aria-hidden="true" />
              <span className="font-receipt text-[11px] tracking-[0.2em] uppercase text-[--bb-warm-gray]">
                Real Walmart products
              </span>
            </div>

            <h1 className="font-display leading-[0.92] text-[--bb-ink] mb-6">
              <span className="block text-[60px] md:text-[80px]">Eat well.</span>
              <span className="block text-[60px] md:text-[80px]">Stay in</span>
              <span className="block text-[60px] md:text-[80px] text-[--bb-forest]">budget.</span>
            </h1>

            <p className="text-base md:text-lg text-[--bb-warm-gray] leading-relaxed max-w-md mb-10">
              Tell us your budget and family size. We match real, in-stock Walmart
              products to build a weekly meal plan you can actually shop from.
            </p>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-10">
              <Link
                href="/planner"
                className="group inline-flex items-center gap-3 bg-[--bb-forest] hover:bg-[--bb-forest-hover] text-[--bb-cream] text-sm font-semibold px-7 py-3.5 rounded-lg transition-colors duration-200"
              >
                Build my plan
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <span className="font-receipt text-[11px] tracking-widest text-[--bb-warm-muted] uppercase">
                Free · No account · ~30 sec
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {[
                "Matches items to your allergies & dislikes",
                "Groups everything into one grocery run",
                "Shows cost per person, per day",
              ].map((point) => (
                <div key={point} className="flex items-center gap-3 text-sm text-[--bb-warm-gray]">
                  <Check className="w-3.5 h-3.5 text-[--bb-forest] shrink-0" />
                  {point}
                </div>
              ))}
            </div>
          </div>

          {/* Right: receipt preview */}
          <div className="md:w-[300px] shrink-0 animate-rise-delay-2">
            <ReceiptPreview />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-[--bb-cream-border]" aria-labelledby="how-it-works-heading">
        <div className="max-w-6xl mx-auto px-6 md:px-10 py-20">
          <h2
            id="how-it-works-heading"
            className="font-receipt text-[10px] tracking-[0.3em] uppercase text-[--bb-warm-muted] mb-14"
          >
            How it works
          </h2>
          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[--bb-cream-border]">
            {[
              {
                n: "01",
                title: "Tell us about your family",
                desc: "Budget, household size, dietary restrictions, foods you hate. Takes 60 seconds.",
              },
              {
                n: "02",
                title: "We match real Walmart products",
                desc: "We query Walmart for in-stock items that fit your needs. If we can't find something, we say so.",
              },
              {
                n: "03",
                title: "Shop from a real list",
                desc: "A day-by-day meal plan and a ready-to-shop grocery list with real prices and quantities.",
              },
            ].map((step, i) => (
              <div
                key={step.n}
                className={`py-8 ${i === 0 ? "" : "md:pl-12"} ${i < 2 ? "md:pr-12" : ""}`}
              >
                <div className="font-display text-[80px] leading-none text-[--bb-cream-border] mb-5 select-none">
                  {step.n}
                </div>
                <h3 className="font-semibold text-[--bb-ink] text-base mb-2">{step.title}</h3>
                <p className="text-sm text-[--bb-warm-gray] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[--bb-forest]">
        <div className="max-w-6xl mx-auto px-6 md:px-10 py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <h2 className="font-display text-3xl md:text-4xl text-[--bb-cream] mb-3">
              Real products. Real prices.
            </h2>
            <p className="text-[--bb-forest-on-dark] text-sm max-w-md leading-relaxed">
              Every item on your list comes from Walmart data.
              If we can&apos;t match something confidently, we flag it — we never make things up.
            </p>
          </div>
          <Link
            href="/planner"
            className="group inline-flex items-center gap-3 bg-[--bb-cream] hover:bg-[--bb-cream-dark] text-[--bb-forest] text-sm font-semibold px-7 py-3.5 rounded-lg transition-colors duration-200 shrink-0"
          >
            Get started
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[--bb-cream-border] bg-[--bb-cream]">
        <div className="max-w-6xl mx-auto px-6 md:px-10 h-12 flex items-center">
          <span className="font-receipt text-[10px] tracking-widest uppercase text-[--bb-warm-muted]">
            © {new Date().getFullYear()} BudgetBasket
          </span>
        </div>
      </footer>
    </main>
  );
}
