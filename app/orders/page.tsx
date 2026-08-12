'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  Package,
  ArrowRight,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { fetchOrdersByEmail } from '@/lib/orders';
import { formatPrice, formatDate } from '@/lib/format';
import type { OrderWithItems } from '@/types';

export default function OrdersPage() {
  const [email, setEmail] = React.useState('');
  const [orders, setOrders] = React.useState<OrderWithItems[]>([]);
  const [searched, setSearched] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [emailError, setEmailError] = React.useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Please enter the email used at checkout.');
      return;
    }
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError(null);
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const data = await fetchOrdersByEmail(trimmed);
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-2 text-3xl font-bold tracking-tight">My Orders</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Enter the email you used at checkout to view your order history.
      </p>

      <form onSubmit={handleSearch} className="mb-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-invalid={!!emailError}
              className={emailError ? 'border-destructive' : ''}
            />
            {emailError && (
              <p className="text-xs text-destructive">{emailError}</p>
            )}
          </div>
          <Button type="submit" disabled={loading} size="lg">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Find orders
              </>
            )}
          </Button>
        </div>
      </form>

      {error && <ErrorState message={error} actionLabel="Try again" actionHref="/orders" />}

      {searched && !loading && !error && orders.length === 0 && (
        <EmptyState
          icon={Package}
          title="No orders found"
          description="We could not find any orders for that email. Double-check the address or place a new order."
          action={
            <Button asChild>
              <Link href="/products">
                Start shopping <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          }
        />
      )}

      {orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((order) => {
            return (
              <div
                key={order.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">
                      {order.id}
                    </p>
                    <p className="text-sm font-medium">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium capitalize text-secondary-foreground">
                    {order.status}
                  </span>
                </div>
                <Separator className="my-3" />
                <div className="space-y-2">
                  {order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                        {item.product?.image_url && (
                          <Image
                            src={item.product.image_url}
                            alt={item.product?.name ?? 'Product'}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="line-clamp-1 text-sm font-medium">
                          {item.product?.name ?? 'Product'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Qty {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-medium">
                        {formatPrice(Number(item.price) * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
                <Separator className="my-3" />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Total ({order.order_items.length}{' '}
                    {order.order_items.length === 1 ? 'item' : 'items'})
                  </span>
                  <span className="text-base font-semibold">
                    {formatPrice(Number(order.total_amount))}
                  </span>
                </div>
                <Button asChild variant="ghost" size="sm" className="mt-3 w-full">
                  <Link href={`/orders/confirmation?id=${order.id}`}>
                    View order details <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
