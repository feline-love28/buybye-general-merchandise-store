'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Package,
  Truck,
  ShieldCheck,
  Headphones,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/components/product-card';
import { ProductCardSkeleton } from '@/components/product-card-skeleton';
import { CATEGORIES, fetchProducts } from '@/lib/products';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/types';

const CATEGORY_ICONS: Record<string, string> = {
  Electronics: 'https://images.pexels.com/photos/7772548/pexels-photo-7772548.jpeg?auto=compress&cs=tinysrgb&h=400&w=400',
  'Home & Kitchen': 'https://images.pexels.com/photos/5447100/pexels-photo-5447100.jpeg?auto=compress&cs=tinysrgb&h=400&w=400',
  Fashion: 'https://images.pexels.com/photos/9327162/pexels-photo-9327162.jpeg?auto=compress&cs=tinysrgb&h=400&w=400',
  Beauty: 'https://images.pexels.com/photos/8015790/pexels-photo-8015790.jpeg?auto=compress&cs=tinysrgb&h=400&w=400',
  Stationery: 'https://images.pexels.com/photos/7657382/pexels-photo-7657382.jpeg?auto=compress&cs=tinysrgb&h=400&w=400',
  Accessories: 'https://images.pexels.com/photos/28086454/pexels-photo-28086454.jpeg?auto=compress&cs=tinysrgb&h=400&w=400',
};

export default function HomePage() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchProducts()
      .then((data) => {
        if (active) setProducts(data);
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
  }, []);

  const featured = products.slice(0, 8);
  const newArrivals = [...products]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-br from-secondary/60 via-background to-accent/5">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              New arrivals every week
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Everything you need, <span className="text-primary">all in one store.</span>
            </h1>
            <p className="max-w-md text-base text-muted-foreground sm:text-lg">
              Shop electronics, home and kitchen, fashion, beauty, stationery,
              and accessories. Quality products, fair prices, and fast delivery.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/products">
                  Shop now <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/products?category=Electronics">Browse deals</Link>
              </Button>
            </div>
            <div className="flex items-center gap-6 pt-4 text-sm text-muted-foreground">
              <div>
                <span className="block text-2xl font-bold text-foreground">
                  {products.length}+
                </span>
                Products
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <span className="block text-2xl font-bold text-foreground">6</span>
                Categories
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <span className="block text-2xl font-bold text-foreground">24h</span>
                Fast shipping
              </div>
            </div>
          </div>
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-2xl border border-border shadow-lg lg:block">
            <Image
              src="https://images.pexels.com/photos/9327162/pexels-photo-9327162.jpeg?auto=compress&cs=tinysrgb&h=800&w=1000"
              alt="Featured merchandise"
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 0vw, 50vw"
            />
          </div>
        </div>
      </section>

      {/* Trust badges */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Truck, title: 'Fast delivery', desc: 'Ships in 24 hours' },
            { icon: ShieldCheck, title: 'Secure checkout', desc: 'Your data is protected' },
            { icon: Package, title: 'Easy returns', desc: '30-day return policy' },
            { icon: Headphones, title: 'Customer support', desc: 'Here to help 7 days a week' },
          ].map((b) => (
            <div key={b.title} className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                <b.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">{b.title}</p>
                <p className="text-xs text-muted-foreground">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Popular categories</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore our most-shopped departments
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/products">
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/products?category=${encodeURIComponent(cat)}`}
              className="group relative flex aspect-square flex-col items-center justify-end overflow-hidden rounded-xl border border-border p-4 transition-all hover:shadow-md"
            >
              <Image
                src={CATEGORY_ICONS[cat] ?? ''}
                alt={cat}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-background/20" />
              <span className="relative z-10 text-center text-sm font-semibold">
                {cat}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Featured products</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Hand-picked favorites from our catalog
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/products">
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
        {error ? (
          <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {error}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))
              : featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* Promotional banner */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-12 text-primary-foreground sm:px-12">
          <div className="relative z-10 max-w-lg">
            <h2 className="text-3xl font-bold tracking-tight">
              Free shipping on orders over ₹500
            </h2>
            <p className="mt-3 text-primary-foreground/80">
              Stock up on the essentials. Use code BUYBYE500 at checkout to get
              free standard shipping on any order of ₹500 or more.
            </p>
            <Button asChild className="mt-6" variant="secondary">
              <Link href="/products">
                Start shopping <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="absolute -right-12 top-0 h-64 w-64 rounded-full bg-primary-foreground/10" />
          <div className="absolute -bottom-16 right-24 h-48 w-48 rounded-full bg-primary-foreground/10" />
        </div>
      </section>

      {/* New arrivals */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">New arrivals</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The latest additions to our store
          </p>
        </div>
        {error ? null : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))
              : newArrivals.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}
