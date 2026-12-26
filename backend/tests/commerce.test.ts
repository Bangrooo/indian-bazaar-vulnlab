import { Role } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

const findOrder = vi.hoisted(() => vi.fn());
vi.mock('../src/config/database', () => ({
  prisma: { order: { findUnique: findOrder } },
  checkDatabase: vi.fn(),
  closeDatabase: vi.fn(),
}));

import { getOrderForUser, renderInvoice } from '../src/services/commerceService';
import { calculateDiscount, calculateSubtotal, escapeHtml } from '../src/utils/commerce';

const user = (role: Role, id = 'user-1') => ({
  id, email: `${id}@example.com`, name: 'Test User', role, createdAt: new Date(), updatedAt: new Date(),
});

describe('commerce calculations and invoice rendering', () => {
  it('calculates subtotal and capped coupon discount in cents', () => {
    const items = [{ quantity: 2, product: { priceCents: 1299 } }, { quantity: 1, product: { priceCents: 499 } }];
    expect(calculateSubtotal(items)).toBe(3097);
    expect(calculateDiscount(3097, 10)).toBe(309);
    expect(calculateDiscount(100, 100)).toBe(100);
  });

  it('escapes invoice values and renders a fictional invoice', () => {
    const html = renderInvoice({
      orderNumber: 'VL-TEST',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      status: 'PAID',
      subtotalCents: 1000,
      discountCents: 100,
      totalCents: 900,
      user: { name: '<script>alert(1)</script>', email: 'user@example.com' },
      items: [{ productName: 'Indian <Spice>', quantity: 1, unitPriceCents: 1000 }],
      coupon: { code: 'WELCOME10' },
    });
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Indian &lt;Spice&gt;');
    expect(html).toContain('Indian Bazaar Invoice');
    expect(html).toContain('₹9.00');
    expect(html).not.toContain('<script>alert(1)</script>');
  });
});

describe('order ownership', () => {
  it('allows the owner and denies another USER', async () => {
    findOrder.mockResolvedValue({ id: 'order-1', userId: 'user-1' });
    await expect(getOrderForUser('order-1', user(Role.USER) as any)).resolves.toBeDefined();
    await expect(getOrderForUser('order-1', user(Role.USER, 'user-2') as any)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('allows an ADMIN to review an order', async () => {
    findOrder.mockResolvedValue({ id: 'order-1', userId: 'user-1' });
    await expect(getOrderForUser('order-1', user(Role.ADMIN, 'admin-1') as any)).resolves.toBeDefined();
  });
});
