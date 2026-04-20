import { env } from "@/lib/env";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t">
      <div className="container flex flex-col sm:flex-row items-center justify-between gap-2 py-6 text-sm text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {env.appName}. Crafted for hungry humans.
        </p>
        <p>Made with Next.js, Node.js, Postgres, Redis & love.</p>
      </div>
    </footer>
  );
}
