'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { cardClass, Message, PageHeader, inputClass, primaryButtonClass, secondaryButtonClass } from '@/components/UI';
import { ApiError, errorMessage, type PublicUser } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import {
  createAdminCoupon, createAdminProduct, deleteAdminCoupon, deleteAdminProduct,
  getAdminCoupons, getAdminOrders, getAdminProducts, getAdminReviews, getAdminStats, getAdminUsers,
  money, updateAdminCoupon, updateAdminOrderStatus, updateAdminProduct, updateAdminReview, updateAdminUserRole,
  type AdminStats, type Coupon, type Order, type Product, type Review,
} from '@/lib/shopApi';

type Tab = 'overview' | 'users' | 'products' | 'orders' | 'coupons' | 'reviews';

const blankProduct = { name: '', description: '', category: '', price: '', stock: '', featured: false, imageUrl: '' };

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [productForm, setProductForm] = useState(blankProduct);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [couponForm, setCouponForm] = useState({ code: '', percentOff: '10' });

  const load = useCallback(async (value: string) => {
    setError('');
    setForbidden(false);
    try {
      const [statsResult, usersResult, productsResult, ordersResult, couponsResult, reviewsResult] = await Promise.all([
        getAdminStats(value), getAdminUsers(value), getAdminProducts(value), getAdminOrders(value), getAdminCoupons(value), getAdminReviews(value),
      ]);
      setStats(statsResult); setUsers(usersResult.users); setProducts(productsResult.products); setOrders(ordersResult.orders); setCoupons(couponsResult.coupons); setReviews(reviewsResult.reviews);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 403) setForbidden(true);
      else setError(errorMessage(caught, 'Unable to load administration data'));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const value = getAccessToken();
    setToken(value);
    if (value) void load(value); else setLoading(false);
  }, [load]);

  async function run(action: () => Promise<unknown>, success: string): Promise<boolean> {
    if (!token) return false;
    setBusy(true); setError(''); setMessage('');
    try {
      await action();
      await load(token);
      setMessage(success);
      return true;
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to complete the request'));
      return false;
    } finally { setBusy(false); }
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    const input = { name: productForm.name, description: productForm.description, category: productForm.category, priceCents: Math.round(Number(productForm.price) * 100), stock: Number(productForm.stock), featured: productForm.featured, imageUrl: productForm.imageUrl || null };
    const saved = await run(() => editingProduct ? updateAdminProduct(token, editingProduct, input) : createAdminProduct(token, input), editingProduct ? 'Product updated.' : 'Product created.');
    if (saved) { setProductForm(blankProduct); setEditingProduct(null); }
  }

  async function saveCoupon(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    const saved = await run(() => createAdminCoupon(token, couponForm.code, Number(couponForm.percentOff)), 'Coupon created.');
    if (saved) setCouponForm({ code: '', percentOff: '10' });
  }

  function editProduct(product: Product) {
    setEditingProduct(product.id);
    setProductForm({ name: product.name, description: product.description, category: product.category, price: (product.priceCents / 100).toFixed(2), stock: String(product.stock), featured: product.featured, imageUrl: product.imageUrl ?? '' });
    setTab('products');
  }

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-12 text-slate-600">Loading administration…</div>;
  if (!token) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Store administration" description="Sign in with an administrator account to manage the store." /><div className="mt-6"><Link href="/login" className={primaryButtonClass}>Sign in</Link></div></div>;
  if (forbidden) return <div className="mx-auto max-w-3xl px-4 py-12"><PageHeader title="Administrator access required" /><div className="mt-6"><Message>You do not have permission to access store administration.</Message><Link href="/profile" className="mt-5 inline-block text-sm font-semibold text-indigo-600">Return to your profile</Link></div></div>;

  const tabs: Array<{ id: Tab; label: string }> = [{ id: 'overview', label: 'Overview' }, { id: 'users', label: 'Users' }, { id: 'products', label: 'Products' }, { id: 'orders', label: 'Orders' }, { id: 'coupons', label: 'Coupons' }, { id: 'reviews', label: 'Reviews' }];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="Store management" title="Administration" description="Manage customers, the catalogue, orders, coupons, and customer reviews." />
      {error && <div className="mt-6"><Message>{error}</Message></div>}{message && <div className="mt-4"><Message tone="success">{message}</Message></div>}
      <div className="mt-6 flex flex-wrap gap-2">{tabs.map((item) => <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => setTab(item.id)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === item.id ? 'bg-indigo-600 text-white' : 'border border-slate-300 bg-white text-slate-600 hover:border-indigo-400'}`}>{item.label}</button>)}</div>

      {tab === 'overview' && <div className="mt-8"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{[['Customers', stats?.users ?? 0], ['Products', stats?.products ?? 0], ['Orders', stats?.orders ?? 0], ['Reviews', stats?.reviews ?? 0], ['Revenue', money(stats?.revenueCents ?? 0)]].map(([label, value]) => <div key={label} className={`${cardClass} p-5`}><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-950">{value}</p></div>)}</div><div className={`${cardClass} mt-6 p-6`}><h2 className="text-lg font-semibold text-slate-950">Recent orders</h2><div className="mt-4 space-y-3">{orders.slice(0, 5).map((order) => <div key={order.id} className="flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-3 text-sm"><span className="font-medium text-slate-900">{order.orderNumber}</span><span className="text-slate-500">{order.user?.email ?? 'Unknown customer'}</span><span className="font-semibold text-slate-900">{money(order.totalCents)}</span></div>)}{orders.length === 0 && <p className="text-sm text-slate-500">No orders have been placed yet.</p>}</div></div></div>}

      {tab === 'users' && <section className={`${cardClass} mt-8 p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">Users and roles</h2><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="pb-3">Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-t border-slate-200"><td className="py-3 font-medium text-slate-900">{user.name}</td><td className="text-slate-600">{user.email}</td><td><select aria-label={`Role for ${user.email}`} value={user.role} disabled={busy} onChange={(event) => void run(() => updateAdminUserRole(token!, user.id, event.target.value as 'USER' | 'ADMIN'), 'User role updated.')} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"><option value="USER">USER</option><option value="ADMIN">ADMIN</option></select></td></tr>)}</tbody></table></div></section>}

      {tab === 'products' && <div className="mt-8 grid items-start gap-6 lg:grid-cols-[360px_1fr]"><section className={`${cardClass} p-5`}><h2 className="text-xl font-semibold text-slate-950">{editingProduct ? 'Edit product' : 'Create product'}</h2><form onSubmit={saveProduct} className="mt-5 space-y-3"><input required className={inputClass} placeholder="Name" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /><input required className={inputClass} placeholder="Category" value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} /><textarea required className={`${inputClass} min-h-24`} placeholder="Description" value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /><div className="grid grid-cols-2 gap-3"><input required type="number" min="0" step="0.01" className={inputClass} placeholder="Price (INR)" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /><input required type="number" min="0" className={inputClass} placeholder="Stock" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></div><input className={inputClass} placeholder="Image path (optional)" value={productForm.imageUrl} onChange={(event) => setProductForm({ ...productForm, imageUrl: event.target.value })} /><label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={productForm.featured} onChange={(event) => setProductForm({ ...productForm, featured: event.target.checked })} />Featured product</label><div className="flex gap-2"><button type="submit" disabled={busy} className={primaryButtonClass}>{editingProduct ? 'Save product' : 'Create product'}</button>{editingProduct && <button type="button" onClick={() => { setEditingProduct(null); setProductForm(blankProduct); }} className={secondaryButtonClass}>Cancel</button>}</div></form></section><section className={`${cardClass} p-5`}><h2 className="text-xl font-semibold text-slate-950">Catalogue</h2><div className="mt-4 space-y-3">{products.map((product) => <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3"><div><p className="font-medium text-slate-900">{product.name}</p><p className="mt-1 text-xs text-slate-500">{product.category} · {money(product.priceCents)} · {product.stock} in stock</p></div><div className="flex gap-2"><button type="button" onClick={() => editProduct(product)} className={secondaryButtonClass}>Edit</button><button type="button" disabled={busy} onClick={() => void run(() => deleteAdminProduct(token!, product.id), 'Product deleted.')} className="rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Delete</button></div></div>)}</div></section></div>}

      {tab === 'orders' && <section className={`${cardClass} mt-8 p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">Orders</h2><div className="mt-5 space-y-3">{orders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3"><div><p className="text-sm font-semibold text-slate-900">{order.orderNumber}</p><p className="mt-1 text-xs text-slate-500">{order.user?.email ?? 'Unknown customer'} · {money(order.totalCents)}</p></div><select aria-label={`Status for ${order.orderNumber}`} value={order.status} disabled={busy} onChange={(event) => void run(() => updateAdminOrderStatus(token!, order.id, event.target.value as Order['status']), 'Order status updated.')} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">{['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((status) => <option key={status} value={status}>{status}</option>)}</select></div>)}{orders.length === 0 && <p className="text-sm text-slate-500">No orders yet.</p>}</div></section>}

      {tab === 'coupons' && <div className="mt-8 grid items-start gap-6 lg:grid-cols-[340px_1fr]"><section className={`${cardClass} p-5`}><h2 className="text-xl font-semibold text-slate-950">Create coupon</h2><form onSubmit={saveCoupon} className="mt-5 space-y-3"><label className="block text-sm font-medium text-slate-700">Code<input required className={`${inputClass} mt-1.5`} value={couponForm.code} onChange={(event) => setCouponForm({ ...couponForm, code: event.target.value.toUpperCase() })} /></label><label className="block text-sm font-medium text-slate-700">Discount percent<input required type="number" min="1" max="100" className={`${inputClass} mt-1.5`} value={couponForm.percentOff} onChange={(event) => setCouponForm({ ...couponForm, percentOff: event.target.value })} /></label><button type="submit" disabled={busy} className={primaryButtonClass}>Create coupon</button></form></section><section className={`${cardClass} p-5`}><h2 className="text-xl font-semibold text-slate-950">Coupons</h2><div className="mt-4 space-y-3">{coupons.map((coupon) => <div key={coupon.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3"><div><p className="font-mono text-sm font-semibold text-slate-900">{coupon.code}</p><p className="mt-1 text-xs text-slate-500">{coupon.percentOff}% off · {coupon.active ? 'active' : 'inactive'}</p></div><div className="flex gap-2"><select aria-label={`Status for ${coupon.code}`} value={String(coupon.active)} disabled={busy} onChange={(event) => void run(() => updateAdminCoupon(token!, coupon.id, { active: event.target.value === 'true' }), 'Coupon updated.')} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"><option value="true">Active</option><option value="false">Inactive</option></select><button type="button" disabled={busy} onClick={() => void run(() => deleteAdminCoupon(token!, coupon.id), 'Coupon deleted.')} className="rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Delete</button></div></div>)}</div></section></div>}

      {tab === 'reviews' && <section className={`${cardClass} mt-8 p-5 sm:p-6`}><h2 className="text-xl font-semibold text-slate-950">Review moderation</h2><div className="mt-5 space-y-4">{reviews.map((review) => <article key={review.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold text-slate-900">{review.product?.name ?? 'Product'} · {review.user.name}</p><p className="mt-1 text-xs text-slate-500">{review.rating}/5 · {review.active ? 'Visible' : 'Hidden'}</p></div><button type="button" disabled={busy} onClick={() => void run(() => updateAdminReview(token!, review.id, !review.active), review.active ? 'Review hidden.' : 'Review published.')} className={secondaryButtonClass}>{review.active ? 'Hide review' : 'Publish review'}</button></div><p className="mt-3 text-sm leading-6 text-slate-600">{review.comment}</p></article>)}{reviews.length === 0 && <p className="text-sm text-slate-500">No reviews yet.</p>}</div></section>}
    </div>
  );
}
