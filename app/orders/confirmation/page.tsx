'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Package,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/error-state';
import { fetchOrderById } from '@/lib/orders';
import { formatPrice, formatDate } from '@/lib/format';
import { calculateShipping, calculateTax } from '@/lib/pricing';
import type { OrderWithItems } from '@/types';

export default function OrderConfirmationPage() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') ?? '';

  const [order, setOrder] = React.useState<OrderWithItems | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!id) {
      setError('Missing order ID.');
      setLoading(false);
      return;
    }
    let active = true;
    fetchOrderById(id)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading your order...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          message={error ?? 'We could not find this order.'}
          actionLabel="Back to home"
          actionHref="/"
        />
      </div>
    );
  }

  const subtotal = order.order_items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );
  const shipping = calculateShipping(subtotal);
  const tax = calculateTax(subtotal);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Success header */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Order confirmed!
        </h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          Thank you for your purchase. We've sent a confirmation email to{' '}
          <span className="font-medium text-foreground">{order.email}</span>.
        </p>
      </div>

      {/* Order info card */}
      <div className="mt-8 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Order ID
            </p>
            <p className="font-mono text-sm font-medium">{order.id}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Placed on
            </p>
            <p className="text-sm font-medium">{formatDate(order.created_at)}</p>
          </div>
        </div>
        <Separator className="my-4" />

        {/* Items */}
        <h2 className="mb-3 text-sm font-semibold">Items</h2>
        <div className="space-y-3">
          {order.order_items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                {item.product?.image_url && (
                  <Image
                    src={item.product.image_url}
                    alt={item.product?.name ?? 'Product'}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {item.product?.name ?? 'Product'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatPrice(Number(item.price))} × {item.quantity}
                </p>
              </div>
              <p className="text-sm font-medium">
                {formatPrice(Number(item.price) * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        <Separator className="my-4" />
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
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
          <Separator className="my-2" />
          <div className="flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(Number(order.total_amount))}</span>
          </div>
        </div>
      </div>

      {/* Customer info */}
      <div className="mt-6 rounded-xl border border-border bg-card p-6">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Package className="h-4 w-4" />
          Shipping to
        </h2>
        <div className="text-sm text-muted-foreground">
          <p className="font-medium text-foreground">{order.customer_name}</p>
          <p>{order.address}</p>
          <p>
            {order.city}, {order.state} {order.postal_code}
          </p>
          <p className="mt-1">{order.phone}</p>
          <p>{order.email}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button asChild size="lg">
          <Link href="/products">
            Continue shopping <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/orders">View my orders</Link>
        </Button>
      </div>
    </div>
  );
}
