import { API_BASE_URL, ApiError, authHeaders, request, type PublicUser } from './api';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
  featured: boolean;
  imageUrl: string | null;
  createdAt?: string;
  updatedAt?: string;
  reviewCount?: number;
  averageRating?: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  active: boolean;
  createdAt: string;
  user: { id: string; name: string; email?: string };
  product?: { id: string; name: string; slug: string };
}

export interface ReviewSummary {
  average: number;
  count: number;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  product: Product;
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotalCents: number;
}

export interface Address {
  id: string;
  label: string;
  type: 'SHIPPING' | 'BILLING';
  fullName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface AddressInput {
  label?: string;
  type?: 'SHIPPING' | 'BILLING';
  isDefault?: boolean;
  fullName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
}

export interface Payment {
  id: string;
  provider: string;
  status: string;
  reference: string;
  amountCents: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  createdAt: string;
  items: OrderItem[];
  coupon?: { code: string } | null;
  payment?: Payment | null;
  shippingAddress?: Record<string, unknown> | null;
  billingAddress?: Record<string, unknown> | null;
  user?: PublicUser;
}

export interface Coupon {
  id: string;
  code: string;
  percentOff: number;
  active: boolean;
  expiresAt: string | null;
}

export interface AdminStats {
  users: number;
  products: number;
  orders: number;
  reviews: number;
  revenueCents: number;
}

export interface ProductQuery {
  search?: string;
  category?: string;
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'name';
  minPrice?: string;
  maxPrice?: string;
  featured?: boolean;
}

export type AddressDetails = Omit<AddressInput, 'label' | 'type' | 'isDefault'>;

export interface CheckoutInput {
  couponCode?: string;
  shippingAddress: AddressDetails;
  billingAddress: AddressDetails;
}

const inrFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function money(cents: number): string {
  return inrFormatter.format(cents / 100);
}

export function getProducts(query: string | ProductQuery = {}): Promise<{ products: Product[] }> {
  const options = typeof query === 'string' ? { search: query } : query;
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const suffix = params.size ? `?${params.toString()}` : '';
  return request<{ products: Product[] }>(`/products${suffix}`);
}

export function getCategories(): Promise<{ categories: string[] }> {
  return request<{ categories: string[] }>('/categories');
}

export function getProduct(idOrSlug: string): Promise<{ product: Product; reviews: Review[]; summary: ReviewSummary }> {
  return request(`/products/${encodeURIComponent(idOrSlug)}`);
}

export function getProductReviews(idOrSlug: string): Promise<{ reviews: Review[] }> {
  return request(`/products/${encodeURIComponent(idOrSlug)}/reviews`);
}

export function createReview(token: string, idOrSlug: string, input: { rating: number; comment: string }): Promise<{ review: Review }> {
  return request(`/products/${encodeURIComponent(idOrSlug)}/reviews`, {
    method: 'POST', headers: authHeaders(token), body: JSON.stringify(input),
  });
}

export function getCoupons(): Promise<{ coupons: Coupon[] }> {
  return request<{ coupons: Coupon[] }>('/coupons');
}

export function submitContact(input: { name: string; email: string; message: string }): Promise<{ notice: string }> {
  return request<{ notice: string }>('/contact', { method: 'POST', body: JSON.stringify(input) });
}

export function getCart(token: string): Promise<Cart> {
  return request<Cart>('/cart', { headers: authHeaders(token) });
}

export function addCartItem(token: string, productId: string, quantity = 1): Promise<unknown> {
  return request('/cart/items', { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ productId, quantity }) });
}

export function updateCartItem(token: string, productId: string, quantity: number): Promise<Cart> {
  return request<Cart>(`/cart/items/${encodeURIComponent(productId)}`, {
    method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ quantity }),
  });
}

export function removeCartItem(token: string, productId: string): Promise<Cart> {
  return request<Cart>(`/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE', headers: authHeaders(token) });
}

export interface CheckoutQuote {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  coupon: { code: string; percentOff: number } | null;
}

export function getCheckoutQuote(token: string, couponCode?: string): Promise<CheckoutQuote> {
  return request<CheckoutQuote>('/checkout/quote', {
    method: 'POST', headers: authHeaders(token), body: JSON.stringify(couponCode ? { couponCode } : {}),
  });
}

export function checkout(token: string, input: CheckoutInput): Promise<{ order: Order }> {
  return request<{ order: Order }>('/checkout', {
    method: 'POST', headers: authHeaders(token), body: JSON.stringify(input),
  });
}

export function getOrder(token: string, orderId: string): Promise<{ order: Order }> {
  return request<{ order: Order }>(`/orders/${encodeURIComponent(orderId)}`, { headers: authHeaders(token) });
}

export function getOrders(token: string): Promise<{ orders: Order[] }> {
  return request<{ orders: Order[] }>('/orders', { headers: authHeaders(token) });
}

export async function getInvoice(token: string, orderId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/orders/${encodeURIComponent(orderId)}/invoice`, { headers: authHeaders(token) });
  if (!response.ok) throw new ApiError(response.status, 'INVOICE_ERROR', 'Unable to generate invoice');
  return response.blob();
}

export function listAddresses(token: string): Promise<{ addresses: Address[] }> {
  return request<{ addresses: Address[] }>('/addresses', { headers: authHeaders(token) });
}

export function createAddress(token: string, input: AddressInput): Promise<{ address: Address }> {
  return request<{ address: Address }>('/addresses', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(input) });
}

export function updateAddress(token: string, id: string, input: AddressInput): Promise<{ address: Address }> {
  return request<{ address: Address }>(`/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify(input) });
}

export function deleteAddress(token: string, id: string): Promise<void> {
  return request<void>(`/addresses/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders(token) });
}

export function getWishlist(token: string): Promise<{ items: Array<{ id: string; productId: string; product: Product }> }> {
  return request('/wishlist', { headers: authHeaders(token) });
}

export function addWishlistItem(token: string, productId: string): Promise<unknown> {
  return request('/wishlist', { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ productId }) });
}

export function removeWishlistItem(token: string, productId: string): Promise<void> {
  return request<void>(`/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE', headers: authHeaders(token) });
}

export function getAdminStats(token: string): Promise<AdminStats> {
  return request<AdminStats>('/admin/stats', { headers: authHeaders(token) });
}

export function getAdminUsers(token: string): Promise<{ users: PublicUser[] }> {
  return request<{ users: PublicUser[] }>('/admin/users', { headers: authHeaders(token) });
}

export function updateAdminUserRole(token: string, id: string, role: 'USER' | 'ADMIN'): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>(`/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ role }) });
}

export function getAdminProducts(token: string): Promise<{ products: Product[] }> {
  return request<{ products: Product[] }>('/admin/products', { headers: authHeaders(token) });
}

export function createAdminProduct(token: string, input: {
  name: string; description: string; category: string; priceCents: number; stock: number;
  featured?: boolean; imageUrl?: string | null;
}): Promise<{ product: Product }> {
  return request<{ product: Product }>('/admin/products', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(input) });
}

export function updateAdminProduct(token: string, id: string, input: Partial<{
  name: string; description: string; category: string; priceCents: number; stock: number; featured: boolean; imageUrl: string | null;
}>): Promise<{ product: Product }> {
  return request<{ product: Product }>(`/admin/products/${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify(input) });
}

export function deleteAdminProduct(token: string, id: string): Promise<void> {
  return request<void>(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders(token) });
}

export function getAdminOrders(token: string): Promise<{ orders: Order[] }> {
  return request<{ orders: Order[] }>('/admin/orders', { headers: authHeaders(token) });
}

export function updateAdminOrderStatus(token: string, id: string, status: Order['status']): Promise<{ order: Order }> {
  return request<{ order: Order }>(`/admin/orders/${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ status }) });
}

export function getAdminCoupons(token: string): Promise<{ coupons: Coupon[] }> {
  return request<{ coupons: Coupon[] }>('/admin/coupons', { headers: authHeaders(token) });
}

export function createAdminCoupon(token: string, code: string, percentOff: number): Promise<{ coupon: Coupon }> {
  return request<{ coupon: Coupon }>('/admin/coupons', { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ code, percentOff, active: true }) });
}

export function updateAdminCoupon(token: string, id: string, input: { active?: boolean; percentOff?: number }): Promise<{ coupon: Coupon }> {
  return request<{ coupon: Coupon }>(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify(input) });
}

export function deleteAdminCoupon(token: string, id: string): Promise<void> {
  return request<void>(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders(token) });
}

export function getAdminReviews(token: string): Promise<{ reviews: Review[] }> {
  return request<{ reviews: Review[] }>('/admin/reviews', { headers: authHeaders(token) });
}

export function updateAdminReview(token: string, id: string, active: boolean): Promise<{ review: Review }> {
  return request<{ review: Review }>(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ active }) });
}
