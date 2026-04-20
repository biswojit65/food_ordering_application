import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, Sparkles, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeaturedRestaurants } from "@/components/home/FeaturedRestaurants";
import { HeroAnimations } from "@/components/home/HeroAnimations";

export default function HomePage() {
  return (
    <div>
      {/* ---- Hero ---- */}
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,hsl(var(--primary)/0.18),transparent_50%),radial-gradient(ellipse_at_bottom_right,hsl(var(--primary)/0.12),transparent_55%)]"
        />
        <div className="container relative grid gap-10 py-16 md:grid-cols-2 md:py-24 md:gap-8 items-center">
          <HeroAnimations>
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Fresh from the kitchen, fast to your door
              </div>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[1.05]">
                Cravings, meet <span className="text-primary">speed</span>.
              </h1>
              <p className="max-w-xl text-lg text-muted-foreground">
                Order from the best restaurants in your city and track every step in real time.
                Hot food, zero guesswork.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link href="/restaurants">
                    Browse restaurants <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/register">Create account</Link>
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
                <Stat icon={<UtensilsCrossed className="h-4 w-4" />} value="2.5k+" label="Restaurants" />
                <Stat icon={<Clock className="h-4 w-4" />} value="28 min" label="Avg delivery" />
                <Stat icon={<ShieldCheck className="h-4 w-4" />} value="99.9%" label="Reliable" />
              </div>
            </div>
          </HeroAnimations>

          <HeroAnimations delay={0.1}>
            <div className="relative h-[320px] md:h-[460px] rounded-2xl border bg-card shadow-xl overflow-hidden">
              <div
                aria-hidden
                className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400&auto=format&fit=crop')] bg-cover bg-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/10 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 rounded-xl border bg-background/80 p-4 backdrop-blur">
                <p className="text-sm text-muted-foreground">Live order</p>
                <p className="font-semibold">Margherita Pizza · Out for delivery</p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-[72%] rounded-full bg-primary transition-all" />
                </div>
              </div>
            </div>
          </HeroAnimations>
        </div>
      </section>

      {/* ---- Featured ---- */}
      <section className="container py-14">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Top picks near you</h2>
            <p className="text-muted-foreground">Handpicked favourites with the highest ratings.</p>
          </div>
          <Button asChild variant="ghost">
            <Link href="/restaurants">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <FeaturedRestaurants />
      </section>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        {icon}
        {label}
      </div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}
