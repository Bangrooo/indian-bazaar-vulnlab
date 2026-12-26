'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { errorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import { addCartItem, addWishlistItem, createReview, getProduct, getWishlist, money, removeWishlistItem, type Product, type Review } from '@/lib/shopApi';
import { cardClass, inputClass, Message, primaryButtonClass, Rating, secondaryButtonClass } from '@/components/UI';

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [wishlisted, setWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getProduct(id);
      setProduct(result.product);
      setReviews(result.reviews);
      const token = getAccessToken();
      if (token) {
        try {
          const wishlist = await getWishlist(token);
          setWishlisted(wishlist.items.some((item) => item.productId === result.product.id));
        } catch { setWishlisted(false); }
      }
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to load product'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function addToCart() {
    const token = getAccessToken();
    if (!token) { router.push('/login'); return; }
    setBusy(true);
    setError('');
    try {
      await addCartItem(token, product?.id ?? id, quantity);
      setMessage('Added to your cart.');
    } catch (caught) { setError(errorMessage(caught, 'Unable to add item')); }
    finally { setBusy(false); }
  }

  async function toggleWishlist() {
    const token = getAccessToken();
    if (!token) { router.push('/login'); return; }
    if (!product) return;
    setBusy(true);
    setError('');
    try {
      if (wishlisted) {
        await removeWishlistItem(token, product.id);
        setWishlisted(false);
        setMessage('Removed from your wish list.');
      } else {
        await addWishlistItem(token, product.id);
        setWishlisted(true);
        setMessage('Saved to your wish list.');
      }
    } catch (caught) { setError(errorMessage(caught, 'Unable to update your wish list')); }
    finally { setBusy(false); }
  }

  async function submitReview(event: FormEvent) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) { router.push('/login'); return; }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await createReview(token, id, { rating: Number(rating), comment });
      setComment('');
      setMessage('Thank you. Your review has been published.');
      await load();
    } catch (caught) { setError(errorMessage(caught, 'Unable to publish review')); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-12 text-slate-600">Loading product…</div>;
  if (!product) return <div className="mx-auto max-w-4xl px-4 py-12"><Message>{error || 'Product not found.'}</Message><Link href="/store" className="mt-4 inline-block text-sm font-semibold text-indigo-600">Back to shop</Link></div>;

  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/store" className="text-sm font-medium text-slate-500 hover:text-indigo-600">← Back to shop</Link>
      <div className={`mt-6 grid gap-8 ${cardClass} p-6 lg:grid-cols-2 lg:p-8`}>
        <div className="aspect-square overflow-hidden rounded-xl bg-slate-100">
          {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-6xl text-indigo-300">N</div>}
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">{product.category}</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{product.name}</h1>
          <div className="mt-3"><Rating average={average} count={reviews.length} /></div>
          <p className="mt-5 leading-7 text-slate-600">{product.description}</p>
          <p className="mt-6 text-3xl font-bold text-slate-950">{money(product.priceCents)}</p>
          <p className="mt-2 text-sm text-slate-500">{product.stock > 0 ? `${product.stock} available` : 'Currently out of stock'}</p>
          {message && <div className="mt-5"><Message tone="success">{message}</Message></div>}
          {error && <div className="mt-5"><Message>{error}</Message></div>}
          <div className="mt-6 flex flex-wrap items-end gap-3">
            <label className="text-sm font-medium text-slate-700">Quantity<input type="number" min={1} max={Math.max(1, product.stock)} value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))} className={`${inputClass} mt-1.5 w-24`} /></label>
            <button type="button" onClick={() => void addToCart()} disabled={busy || product.stock === 0} className={primaryButtonClass}>{product.stock === 0 ? 'Out of stock' : 'Add to cart'}</button>
            <button type="button" onClick={() => void toggleWishlist()} disabled={busy} className={secondaryButtonClass}>{wishlisted ? 'Remove from wish list' : 'Save to wish list'}</button>
          </div>
        </div>
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Customer reviews</h2>
          <div className="mt-5 space-y-4">
            {reviews.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">No reviews yet. Be the first to share your experience.</p> : reviews.map((review) => <article key={review.id} className={`${cardClass} p-5`}><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold text-slate-900">{review.user.name}</p><Rating average={review.rating} count={1} compact /></div><p className="mt-3 text-sm leading-6 text-slate-600">{review.comment}</p><p className="mt-3 text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</p></article>)}
          </div>
        </div>
        <aside className={`${cardClass} h-fit p-5`}>
          <h2 className="text-lg font-semibold text-slate-950">Write a review</h2>
          <p className="mt-2 text-sm text-slate-500">Share your experience with this product.</p>
          <form onSubmit={submitReview} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">Rating<select className={`${inputClass} mt-1.5`} value={rating} onChange={(event) => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} star{value === 1 ? '' : 's'}</option>)}</select></label>
            <label className="block text-sm font-medium text-slate-700">Review<textarea className={`${inputClass} mt-1.5 min-h-28`} value={comment} onChange={(event) => setComment(event.target.value)} minLength={1} maxLength={2000} required placeholder="What did you think?" /></label>
            <button type="submit" disabled={busy} className={`${primaryButtonClass} w-full`}>Publish review</button>
          </form>
        </aside>
      </section>
    </div>
  );
}
