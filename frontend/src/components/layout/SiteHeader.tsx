"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, LogOut, ShoppingBag, UtensilsCrossed, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth, useLogout } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useNotifications } from "@/hooks/useNotifications";
import { env } from "@/lib/env";
import { useSocket } from "@/providers/SocketProvider";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();
  const cart = useCart();
  const notifs = useNotifications();
  const { connected } = useSocket();

  const cartCount = cart.data?.items.reduce((s, i) => s + i.qty, 0) ?? 0;
  const unread = notifs.data?.items.filter((n) => !n.read_at).length ?? 0;

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
          <motion.div
            whileHover={{ rotate: -8, scale: 1.05 }}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <UtensilsCrossed className="h-5 w-5" />
          </motion.div>
          <span className="text-lg font-bold tracking-tight">{env.appName}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          <HeaderLink href="/" label="Home" active={pathname === "/"} />
          {/* Restaurants is only relevant for customers and unauthenticated visitors */}
          {(!user || user.role === "customer") && (
            <HeaderLink href="/restaurants" label="Restaurants" active={pathname?.startsWith("/restaurants") ?? false} />
          )}
          {user?.role === "customer" && (
            <HeaderLink href="/orders" label="Orders" active={pathname?.startsWith("/orders") ?? false} />
          )}
          {user?.role === "admin" && (
            <HeaderLink href="/admin" label="Admin" active={pathname?.startsWith("/admin") ?? false} />
          )}
          {user?.role === "restaurant_owner" && (
            <HeaderLink href="/owner" label="My Restaurant" active={pathname?.startsWith("/owner") ?? false} />
          )}
          {user?.role === "delivery_partner" && (
            <HeaderLink href="/rider" label="Deliveries" active={pathname?.startsWith("/rider") ?? false} />
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user && (
            <span
              title={connected ? "Live updates connected" : "Reconnecting…"}
              className={cn(
                "hidden md:inline-flex h-2.5 w-2.5 rounded-full",
                connected ? "bg-emerald-500" : "bg-amber-500 animate-pulse",
              )}
            />
          )}

          {user?.role === "customer" && (
            <Link href="/cart" className="relative">
              <Button variant="ghost" size="icon" aria-label="Cart">
                <ShoppingBag className="h-5 w-5" />
              </Button>
              {cartCount > 0 && (
                <Badge
                  variant="default"
                  className="pointer-events-none absolute -right-1 -top-1 h-5 min-w-5 justify-center px-1 text-[10px]"
                >
                  {cartCount}
                </Badge>
              )}
            </Link>
          )}

          {user && (
            <Link href="/notifications" className="relative">
              <Button variant="ghost" size="icon" aria-label="Notifications">
                <Bell className="h-5 w-5" />
              </Button>
              {unread > 0 && (
                <span className="pointer-events-none absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
              )}
            </Link>
          )}

          {user ? (
            <>
              <Link href="/profile">
                <Button variant="ghost" size="icon" aria-label="Profile">
                  <UserIcon className="h-5 w-5" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => logout.mutate()}
                className="hidden sm:inline-flex"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => router.push("/login")}>
                Log in
              </Button>
              <Button size="sm" onClick={() => router.push("/register")}>
                Sign up
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function HeaderLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-md px-3 py-2 transition-colors hover:bg-accent",
        active && "text-primary",
      )}
    >
      {label}
    </Link>
  );
}
