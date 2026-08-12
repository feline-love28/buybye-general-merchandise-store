export const SHIPPING_FLAT = 99;
export const FREE_SHIPPING_THRESHOLD = 500;
export const TAX_RATE = 0.08;

export function calculateShipping(subtotal: number): number {
  if (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return SHIPPING_FLAT;
}

export function calculateTax(subtotal: number): number {
  return subtotal * TAX_RATE;
}

export function calculateGrandTotal(subtotal: number): number {
  return subtotal + calculateShipping(subtotal) + calculateTax(subtotal);
}
