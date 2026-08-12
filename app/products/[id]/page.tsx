'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Minus,
  Plus,
  ShoppingBag,
  Check,
  AlertCircle,
  PackageX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ProductCard } from '@/components/product-card';
import { ErrorState } from '@/components/error-state';
import { EmptyState } from '@/components/empty-state';
import { useCart } from '@/components/cart-provider';
import { useToast } from '@/hooks/use-toast';
import { fetchProductById, fetchRelatedProducts } from '@/lib/products';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/types';

export default function ProductDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { addItem } = useCart();
  const { toast } = useToast();

  const [product, setProduct] = React.useState<Product | null>(null);
  const [related, setRelated] = React.useState<Product[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [quantity, setQuantity] = React.useState(1);

  React.useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    setQuantity(1);
    fetchProductById(id)
      .then(async (p) => {
        if (!active) return;
        setProduct(p);
        if (p) {
          const rel = await fetchRelatedProducts(p.category, p.id, 4);
          if (active) setRelated(rel);
        }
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
    return <ProductDetailsSkeleton />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState message={error} actionLabel="Back to products" actionHref="/products" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          description="This product may have been removed or is no longer available."
          action={
            <Button asChild>
              <Link href="/products">Browse products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const maxQty = product.stock;
  const qtyError = quantity > maxQty;

  const handleAddToCart = () => {
    if (outOfStock || qtyError) return;
    addItem(product, quantity);
    toast({
      title: 'Added to cart',
      description: `${quantity} × ${product.name} is now in your cart.`,
    });
  };

  const handleBuyNow = () => {
    if (outOfStock || qtyError) return;
    addItem(product, quantity);
    router.push('/cart');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/products"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to products
      </Link>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Image */}
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4">
          <Badge variant="secondary" className="w-fit">
            {product.category}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
          <p className="text-3xl font-semibold text-primary">
            {formatPrice(Number(product.price))}
          </p>
          <div className="flex items-center gap-2 text-sm">
            {outOfStock ? (
              <span className="inline-flex items-center gap-1 font-medium text-destructive">
                <AlertCircle className="h-4 w-4" />
                Out of stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-green-600">
                <Check className="h-4 w-4" />
                In stock ({product.stock} available)
              </span>
            )}
          </div>
          <p className="text-base leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          {/* Quantity selector */}
          <div className="mt-2 flex flex-col gap-3">
            <label htmlFor="quantity" className="text-sm font-medium">
              Quantity
            </label>
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-input">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-r-none"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={outOfStock || quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <input
                  id="quantity"
                  type="number"
                  min={1}
                  max={maxQty}
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (isNaN(val)) {
                      setQuantity(1);
                    } else {
                      setQuantity(Math.max(1, val));
                    }
                  }}
                  className="h-10 w-14 border-x border-input bg-transparent text-center text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-l-none"
                  onClick={() =>
                    setQuantity((q) => Math.min(maxQty > 0 ? maxQty : 1, q + 1))
                  }
                  disabled={outOfStock || quantity >= maxQty}
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {qtyError && (
                <span className="text-sm text-destructive">
                  Only {maxQty} in stock
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              className="flex-1"
              onClick={handleAddToCart}
              disabled={outOfStock || qtyError}
            >
              <ShoppingBag className="mr-2 h-5 w-5" />
              Add to cart
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="flex-1"
              onClick={handleBuyNow}
              disabled={outOfStock || qtyError}
            >
              Buy now
            </Button>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold tracking-tight">
            Related products
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProductDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="mb-6 h-4 w-32" />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-40" />
          <div className="flex gap-3">
            <Skeleton className="h-11 flex-1" />
            <Skeleton className="h-11 flex-1" />
          </div>
        </div>
      </div>
    </div>
  );
}
