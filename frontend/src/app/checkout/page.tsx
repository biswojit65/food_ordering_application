"use client";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/hooks/useCart";
import { useCreateOrder } from "@/hooks/useOrders";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const Schema = z.object({
  line1: z.string().min(4),
  city: z.string().min(2),
  pincode: z.string().min(3),
  instructions: z.string().max(240).optional(),
  paymentMethod: z.enum(["card", "upi", "cod", "wallet"]),
});
type FormValues = z.infer<typeof Schema>;

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, user, hydrated } = useAuth();
  const cart = useCart();
  const create = useCreateOrder();

  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: { paymentMethod: "card" },
  });

  if (!hydrated || (isAuthenticated && cart.isPending)) {
    return (
      <div className="container py-8">
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }
  if (!isAuthenticated || user?.role !== "customer") {
    router.replace("/login?next=/checkout");
    return null;
  }
  if (!cart.data || cart.data.items.length === 0) {
    router.replace("/cart");
    return null;
  }

  const onSubmit = handleSubmit(async (values) => {
    const order = await create.mutateAsync({
      deliveryAddress: {
        line1: values.line1,
        city: values.city,
        pincode: values.pincode,
        instructions: values.instructions,
      },
      paymentMethod: values.paymentMethod,
    });
    router.push(`/orders/${order.id}`);
  });

  return (
    <div className="container py-8 grid gap-8 lg:grid-cols-[1fr_360px]">
      <form onSubmit={onSubmit} className="space-y-6">
        <h1 className="text-2xl font-bold">Checkout</h1>

        <section className="rounded-xl border bg-card p-6 space-y-4">
          <h2 className="font-semibold">Delivery address</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Address" error={formState.errors.line1?.message}>
              <Input placeholder="221B Baker Street" {...register("line1")} />
            </Field>
            <Field label="City" error={formState.errors.city?.message}>
              <Input placeholder="Mumbai" {...register("city")} />
            </Field>
            <Field label="Pincode" error={formState.errors.pincode?.message}>
              <Input placeholder="400001" {...register("pincode")} />
            </Field>
            <Field label="Instructions (optional)">
              <Input placeholder="Ring twice" {...register("instructions")} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6 space-y-4">
          <h2 className="font-semibold">Payment method</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["card", "upi", "cod", "wallet"] as const).map((m) => (
              <label
                key={m}
                className="flex cursor-pointer items-center gap-3 rounded-md border p-3 hover:bg-accent"
              >
                <input type="radio" value={m} {...register("paymentMethod")} />
                <span className="capitalize">
                  {m === "cod" ? "Cash on delivery" : m.toUpperCase()}
                </span>
              </label>
            ))}
          </div>
        </section>

        <Button type="submit" size="lg" disabled={create.isPending}>
          {create.isPending ? "Placing order…" : `Place order · ${formatCurrency(cart.data.totalCents)}`}
        </Button>
      </form>

      <aside className="h-fit rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Summary</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {cart.data.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span className="min-w-0 truncate">
                {i.qty}× {i.name}
              </span>
              <span className="tabular-nums">{formatCurrency(i.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        <div className="my-3 h-px bg-border" />
        <div className="space-y-1 text-sm">
          <Row label="Subtotal" value={formatCurrency(cart.data.subtotalCents)} />
          <Row
            label="Delivery"
            value={cart.data.deliveryCents === 0 ? "Free" : formatCurrency(cart.data.deliveryCents)}
          />
          <Row label="Taxes" value={formatCurrency(cart.data.taxCents)} />
        </div>
        <div className="mt-3 flex justify-between font-semibold text-lg">
          <span>Total</span>
          <span>{formatCurrency(cart.data.totalCents)}</span>
        </div>
      </aside>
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
