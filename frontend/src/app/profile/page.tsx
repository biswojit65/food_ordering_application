"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth, useLogout } from "@/hooks/useAuth";
import { AuthService } from "@/services/auth.service";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const { user, hydrated } = useAuth();
  const router = useRouter();
  const logout = useLogout();
  const [qr, setQr] = useState<string | null>(null);
  const [token, setToken] = useState("");

  if (!hydrated) return null;
  if (!user) {
    router.replace("/login?next=/profile");
    return null;
  }

  const start2fa = async () => {
    try {
      const r = await AuthService.setup2fa();
      setQr(r.qrDataUrl);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const enable = async () => {
    try {
      await AuthService.enable2fa(token);
      toast.success("2FA enabled");
      setQr(null);
      setToken("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const disable = async () => {
    try {
      await AuthService.disable2fa();
      toast.success("2FA disabled");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="container py-8 max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Your profile</h1>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div>
            <span className="text-muted-foreground">Name: </span>
            {user.name}
          </div>
          <div>
            <span className="text-muted-foreground">Email: </span>
            {user.email}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Role:</span>
            <Badge variant="secondary" className="capitalize">
              {user.role.replace("_", " ")}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Two-factor authentication</CardTitle>
        </CardHeader>
        <CardContent>
          {user.totpEnabled ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                2FA is <Badge variant="success">enabled</Badge> on this account.
              </p>
              <Button variant="destructive" size="sm" onClick={disable}>
                Disable 2FA
              </Button>
            </div>
          ) : qr ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Scan the QR with Google Authenticator, Authy, or 1Password — then enter the code.
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="2FA QR" className="h-48 w-48 rounded-md border" />
              <div className="flex gap-2 max-w-xs">
                <input
                  className="h-10 flex-1 rounded-md border px-3 text-sm"
                  placeholder="123456"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  maxLength={6}
                />
                <Button onClick={enable} disabled={token.length !== 6}>
                  Enable
                </Button>
              </div>
            </div>
          ) : (
            <Button onClick={start2fa}>Enable 2FA</Button>
          )}
        </CardContent>
      </Card>

      <div className="pt-2">
        <Button variant="outline" onClick={() => logout.mutate()}>
          Log out of all sessions
        </Button>
      </div>
    </div>
  );
}
