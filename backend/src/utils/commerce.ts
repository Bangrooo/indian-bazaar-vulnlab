export interface PricedCartItem {
  quantity: number;
  product: { priceCents: number };
}

export function calculateSubtotal(items: PricedCartItem[]): number {
  return items.reduce((total, item) => total + item.product.priceCents * item.quantity, 0);
}

export function calculateDiscount(subtotalCents: number, percentOff: number): number {
  if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 100) {
    throw new Error('Coupon percentage must be between 1 and 100');
  }
  return Math.min(subtotalCents, Math.floor((subtotalCents * percentOff) / 100));
}

const inrFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function formatMoney(cents: number): string {
  return inrFormatter.format(cents / 100);
}

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
