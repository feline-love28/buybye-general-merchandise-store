export type Category =
  | 'Electronics'
  | 'Home & Kitchen'
  | 'Fashion'
  | 'Beauty'
  | 'Stationery'
  | 'Accessories';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  stock: number;
  created_at: string;
}

export interface Order {
  id: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  created_at: string;
  product?: Pick<Product, 'name' | 'image_url' | 'category'>;
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CheckoutFormValues {
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
}

export interface PlaceOrderResult {
  order_id: string;
  total_amount: number;
}

export interface FieldErrors {
  [key: string]: string;
}
