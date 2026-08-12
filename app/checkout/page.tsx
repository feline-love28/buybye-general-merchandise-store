'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/empty-state';
import { useCart } from '@/components/cart-provider';
import { useToast } from '@/hooks/use-toast';
import { placeOrder } from '@/lib/orders';
import { validateCheckout } from '@/lib/validation';
import { formatPrice } from '@/lib/format';
import { calculateShipping, calculateTax, calculateGrandTotal } from '@/lib/pricing';
import type { CheckoutFormValues, FieldErrors } from '@/types';

const EMPTY_FORM: CheckoutFormValues = {
  customer_name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postal_code: '',
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, totalItems, clearCart } = useCart();
  const { toast } = useToast();

  const [form, setForm] = React.useState<CheckoutFormValues>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => setHydrated(true), []);

  const shipping = calculateShipping(subtotal);
  const tax = calculateTax(subtotal);
  const total = calculateGrandTotal(subtotal);

  const handleChange = (field: keyof CheckoutFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCheckout(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast({
        title: 'Please fix the errors',
        description: 'Some required fields are missing or invalid.',
        variant: 'destructive',
      });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const payload = items.map((i) => ({
        product_id: i.product.id,
        quantity: i.quantity,
      }));
      const result = await placeOrder(form, payload);
      clearCart();
      toast({
        title: 'Order placed!',
        description: 'Your order has been confirmed.',
      });
      router.push(`/orders/confirmation?id=${result.order_id}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to place order.';
      toast({
        title: 'Order failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (hydrated && items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="mb-8 text-3xl font-bold tracking-tight">Checkout</h1>
        <EmptyState
          icon={Lock}
          title="Your cart is empty"
          description="Add products to your cart before checking out."
          action={
            <Button asChild>
              <Link href="/products">Browse products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/cart"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to cart
      </Link>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
        {/* Form fields */}
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Contact information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="customer_name"
                label="Full name"
                value={form.customer_name}
                onChange={(v) => handleChange('customer_name', v)}
                error={errors.customer_name}
                autoComplete="name"
              />
              <FormField
                id="email"
                label="Email"
                type="email"
                value={form.email}
                onChange={(v) => handleChange('email', v)}
                error={errors.email}
                autoComplete="email"
              />
              <FormField
                id="phone"
                label="Phone number"
                type="tel"
                value={form.phone}
                onChange={(v) => handleChange('phone', v)}
                error={errors.phone}
                autoComplete="tel"
              />
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Shipping address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField
                  id="address"
                  label="Street address"
                  value={form.address}
                  onChange={(v) => handleChange('address', v)}
                  error={errors.address}
                  autoComplete="street-address"
                />
              </div>
              <FormField
                id="city"
                label="City"
                value={form.city}
                onChange={(v) => handleChange('city', v)}
                error={errors.city}
                autoComplete="address-level2"
              />
              <FormField
                id="state"
                label="State / Province"
                value={form.state}
                onChange={(v) => handleChange('state', v)}
                error={errors.state}
                autoComplete="address-level1"
              />
              <FormField
                id="postal_code"
                label="Postal code"
                value={form.postal_code}
                onChange={(v) => handleChange('postal_code', v)}
                error={errors.postal_code}
                autoComplete="postal-code"
              />
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-lg bg-secondary/50 p-4 text-sm text-muted-foreground">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              This is a demo store. No real payment is processed. Your order is
              saved securely in our database and stock is updated automatically.
            </p>
          </div>
        </div>

        {/* Order summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto">
              {items.map((item) => (
                <div key={item.product.id} className="flex gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    <Image
                      src={item.product.image_url}
                      alt={item.product.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-center">
                    <p className="line-clamp-1 text-sm font-medium">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(Number(item.product.price))} × {item.quantity}
                    </p>
                  </div>
                  <p className="self-center text-sm font-medium">
                    {formatPrice(Number(item.product.price) * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Items ({totalItems})
                </span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax (8% GST)</span>
                <span>{formatPrice(tax)}</span>
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
            <Button
              type="submit"
              size="lg"
              className="mt-6 w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Placing order...
                </>
              ) : (
                'Place order'
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
}

function FormField({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  autoComplete,
}: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={error ? 'border-destructive focus-visible:ring-destructive' : ''}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
