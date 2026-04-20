"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { tokenStore } from "@/lib/tokenStore";

export default function OAuthCallbackPage() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const access = params.get("access");
    const refresh = params.get("refresh");
    if (access && refresh) {
      tokenStore.set(access, refresh);
      window.location.replace("/");
    } else {
      router.replace("/login?error=oauth");
    }
  }, [params, router]);

  return <p className="container py-12 text-center text-muted-foreground">Signing you in…</p>;
}
