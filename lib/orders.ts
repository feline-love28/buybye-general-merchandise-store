'use client';

import { supabase } from '@/lib/supabase/client';
import type { CheckoutFormValues, PlaceOrderResult, OrderWithItems } from '@/types';

export interface CartItemPayload {
  product_id: string;
  quantity: number;
}

export async function placeOrder(
  values: CheckoutFormValues,
  items: CartItemPayload[]
): Promise<PlaceOrderResult> {
  const { data, error } = await supabase.rpc('place_order', {
    p_customer_name: values.customer_name,
    p_email: values.email,
    p_phone: values.phone,
    p_address: values.address,
    p_city: values.city,
    p_state: values.state,
    p_postal_code: values.postal_code,
    p_items: items as unknown as never,
  });

  if (error) {
    throw new Error(error.message || 'Failed to place order. Please try again.');
  }
  return data as PlaceOrderResult;
}

export async function fetchOrderById(id: string): Promise<OrderWithItems | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error('Failed to load order. Please try again.');
  return (data as OrderWithItems) ?? null;
}

export async function fetchOrdersByEmail(email: string): Promise<OrderWithItems[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('email', email.toLowerCase())
    .order('created_at', { ascending: false });
  if (error) throw new Error('Failed to load orders. Please try again.');
  return (data ?? []) as OrderWithItems[];
}
