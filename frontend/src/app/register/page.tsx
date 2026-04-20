"use client";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRegister } from "@/hooks/useAuth";

const Schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, "needs uppercase")
    .regex(/[a-z]/, "needs lowercase")
    .regex(/[0-9]/, "needs digit"),
  phone: z.string().min(7).max(20).optional().or(z.literal("")),
  role: z.enum(["customer", "restaurant_owner", "delivery_partner"]).default("customer"),
});
type Values = z.infer<typeof Schema>;

export default function RegisterPage() {
  const register = useRegister();
  const form = useForm<Values>({
    resolver: zodResolver(Schema),
    defaultValues: { role: "customer" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    await register.mutateAsync({
      email: v.email,
      password: v.password,
      name: v.name,
      role: v.role,
      phone: v.phone || undefined,
    });
  });

  return (
    <div className="container flex min-h-[calc(100dvh-64px)] items-center justify-center py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card>
          <CardHeader>
            <CardTitle>Create your account</CardTitle>
            <p className="text-sm text-muted-foreground">Takes under 30 seconds.</p>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSubmit}>
              <Field label="Full name" error={errors.name?.message}>
                <Input {...form.register("name")} />
              </Field>
              <Field label="Email" error={errors.email?.message}>
                <Input type="email" {...form.register("email")} />
              </Field>
              <Field label="Password" error={errors.password?.message}>
                <Input type="password" {...form.register("password")} />
              </Field>
              <Field label="Phone (optional)">
                <Input {...form.register("phone")} />
              </Field>
              <Field label="I am a…">
                <select
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  {...form.register("role")}
                >
                  <option value="customer">Customer</option>
                  <option value="restaurant_owner">Restaurant owner</option>
                  <option value="delivery_partner">Delivery partner</option>
                </select>
              </Field>
              <Button className="w-full" type="submit" disabled={register.isPending}>
                {register.isPending ? "Creating…" : "Create account"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already registered?{" "}
                <Link href="/login" className="text-primary font-medium">
                  Log in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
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
