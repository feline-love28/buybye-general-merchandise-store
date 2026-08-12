# BuyBye — General Merchandise Store

A full-stack e-commerce web application built as an internship project. BuyBye demonstrates a professional frontend, real backend functionality, database integration, validation, error handling, and a complete shopping flow from browsing to order confirmation.

## Features

- **Home page** — hero, featured products, popular categories, new arrivals, promotional banner, trust badges
- **Products page** — searchable, filterable, sortable product grid with loading skeletons and empty states
- **Product details** — large image, description, stock status, quantity selector, add to cart, related products
- **Shopping cart** — add/remove items, adjust quantities, subtotal/total, stock limits, persisted in localStorage
- **Checkout** — validated contact + shipping form, client-side and server-side validation, simulated order placement
- **Order confirmation** — order ID, itemized summary, customer info, return-to-shopping
- **Orders** — look up past orders by email
- **Responsive** — mobile, tablet, and desktop layouts with a mobile navigation drawer
- **Toast notifications** — feedback for cart actions and errors
- **Error handling** — product-not-found, empty results, network errors, checkout validation, friendly messages

## Technology Stack

- **Framework:** Next.js (App Router) + React
- **Language:** TypeScript
- **Styling:** Tailwind CSS + shadcn/ui components
- **Icons:** lucide-react
- **Database & Backend:** Supabase (PostgreSQL) with Row Level Security and a `SECURITY DEFINER` RPC for order placement
- **Image hosting:** Pexels (license-free stock photos)

## Architecture

```
app/                    Next.js App Router pages
  layout.tsx            Root layout (CartProvider, Navbar, Footer, Toaster)
  page.tsx              Home
  products/page.tsx     Product listing
  products/[id]/page.tsx Product details
  cart/page.tsx         Shopping cart
  checkout/page.tsx     Checkout form
  orders/page.tsx       Order lookup by email
  orders/confirmation/  Order confirmation
components/             Reusable UI components
  ui/                   shadcn/ui primitives
  cart-provider.tsx     Cart context (localStorage-backed)
  navbar.tsx, footer.tsx, product-card.tsx, ...
lib/                   Business logic
  supabase/client.ts    Browser Supabase client
  supabase/server.ts    Server Supabase client
  products.ts           Product fetch helpers
  orders.ts             Order placement + lookup
  validation.ts         Checkout form validation
  format.ts             Price/date formatting
types/                 Shared TypeScript types
supabase/migrations/  SQL migrations (applied via Supabase MCP)
```

### Frontend

- React Server Components where possible; client components (`'use client'`) for interactive pages (cart, checkout, product details)
- Cart state lives in a React context (`CartProvider`) and persists to `localStorage`
- All product data is fetched from Supabase — no hardcoded product lists
- Loading skeletons, empty states, and error states for every async view

### Backend

- **Products:** read directly from the `products` table via the Supabase JS client (RLS allows public reads)
- **Orders:** placed through a `place_order()` PostgreSQL function (`SECURITY DEFINER`) that:
  - Validates all customer fields (name, email, phone, address, city, state, postal code)
  - Recalculates the order total from **database** product prices — never trusts client-sent prices or totals
  - Checks stock availability for every item and fails atomically if any product is out of stock
  - Decrements product stock and creates the order + order items in a single transaction
  - Returns the new order ID and the server-calculated total
- No service-role key is exposed to the browser; only the public anon key is used

### Database

Three tables with relationships and Row Level Security:

| Table | Purpose | RLS |
|-------|---------|-----|
| `products` | Catalog | Public read, no public write |
| `orders` | Order headers | Public insert + read |
| `order_items` | Order line items | Public insert + read (FK to orders + products) |

**`place_order()` RPC** — the only write path for orders. It enforces validation, price recalculation, and stock checks server-side.

## Database Schema

```sql
products (
  id uuid PK,
  name text,
  description text,
  price numeric(10,2),
  category text,
  image_url text,
  stock integer,
  created_at timestamptz
)

orders (
  id uuid PK,
  customer_name text,
  email text,
  phone text,
  address text,
  city text,
  state text,
  postal_code text,
  total_amount numeric(10,2),
  status text default 'confirmed',
  created_at timestamptz
)

order_items (
  id uuid PK,
  order_id uuid FK -> orders,
  product_id uuid FK -> products,
  quantity integer,
  price numeric(10,2),
  created_at timestamptz
)
```

Seed data: 18 products across 6 categories (Electronics, Home & Kitchen, Fashion, Beauty, Stationery, Accessories).

## Environment Variables

Create a `.env` file (see `.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Only the public URL and anon key are needed — the app never uses the service-role key in the browser.

## Installation

```bash
npm install
```

## Running Locally

```bash
npm run dev
```

The app runs on the dev server automatically. Open the preview URL to view it.

## Seeding the Database

The database schema and seed data are applied via the Supabase migration in `supabase/migrations/`. The migration creates all tables, RLS policies, the `place_order()` function, and inserts 18 sample products. It is idempotent and safe to re-run.

## Testing the Main Flow

1. **Home** — browse featured products and categories
2. **Products** — filter by category, search, sort
3. **Product details** — choose quantity, add to cart
4. **Cart** — adjust quantities, remove items, see totals
5. **Checkout** — fill the form, see validation errors, place order
6. **Order confirmation** — view order ID and summary
7. **Orders** — look up past orders by email

## Future Improvements

- User authentication (Supabase Auth) for persistent order history
- Real payment processing (Stripe)
- Product reviews and ratings
- Wishlist functionality
- Admin dashboard for inventory management
- Pagination/infinite scroll for large catalogs
- Order tracking and shipment status
