"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLogin } from "@/hooks/useAuth";

const Schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totp: z.string().regex(/^\d{6}$/).optional().or(z.literal("")),
});
type Values = z.infer<typeof Schema>;

export default function LoginPage() {
  const login = useLogin();
  const [mfaRequired, setMfaRequired] = useState(false);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(Schema) });

  const onSubmit = handleSubmit(async (v) => {
    const res = await login.mutateAsync({
      email: v.email,
      password: v.password,
      totp: v.totp || undefined,
    });
    if ("mfaRequired" in res && res.mfaRequired) setMfaRequired(true);
  });

  return (
    <div className="container flex min-h-[calc(100dvh-64px)] items-center justify-center py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <Card>
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <p className="text-sm text-muted-foreground">Log in to order something delicious.</p>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSubmit}>
              <Field label="Email" error={formState.errors.email?.message}>
                <Input type="email" autoComplete="email" {...register("email")} />
              </Field>
              <Field label="Password" error={formState.errors.password?.message}>
                <Input type="password" autoComplete="current-password" {...register("password")} />
              </Field>
              {mfaRequired && (
                <Field label="2FA code" error={formState.errors.totp?.message}>
                  <Input placeholder="123456" inputMode="numeric" maxLength={6} {...register("totp")} />
                </Field>
              )}
              <Button className="w-full" type="submit" disabled={login.isPending}>
                {login.isPending ? "Signing in…" : "Sign in"}
              </Button>
              <div className="grid gap-2">
                <a
                  href="/api/auth/google"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md border text-sm font-medium hover:bg-accent"
                >
                  Continue with Google
                </a>
              </div>
              <p className="text-center text-sm text-muted-foreground">
                No account?{" "}
                <Link href="/register" className="text-primary font-medium">
                  Create one
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
          <p className="font-medium">Test accounts (all use <code>Password123!</code>):</p>
          <ul className="mt-1 list-disc pl-5 space-y-0.5">
            <li>customer@swift.local</li>
            <li>owner@swift.local</li>
            <li>rider@swift.local</li>
            <li>admin@swift.local</li>
          </ul>
        </div>
      </motion.div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
