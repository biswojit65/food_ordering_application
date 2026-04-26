"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const roleAction: Record<string, { label: string; href: string }> = {
  customer: { label: "View my orders", href: "/orders" },
  restaurant_owner: { label: "My restaurant dashboard", href: "/owner" },
  delivery_partner: { label: "My deliveries", href: "/rider" },
  admin: { label: "Admin dashboard", href: "/admin" },
};

export function HeroCta() {
  const { user, hydrated } = useAuth();

  // During SSR / hydration keep the unauthenticated layout to avoid shift.
  if (!hydrated) {
    return (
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
    );
  }

  if (user) {
    const action = roleAction[user.role];
    return (
      <div className="flex flex-wrap gap-3">
        {user.role === "customer" && (
          <Button asChild size="lg">
            <Link href="/restaurants">
              Browse restaurants <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
        {action && (
          <Button asChild size="lg" variant={user.role === "customer" ? "outline" : "default"}>
            <Link href={action.href}>{action.label}</Link>
          </Button>
        )}
      </div>
    );
  }

  return (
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
  );
}
