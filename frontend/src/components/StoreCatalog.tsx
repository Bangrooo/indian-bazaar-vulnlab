'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { getAccessToken } from '@/lib/auth';
import { errorMessage } from '@/lib/api';
import { addCartItem, getCategories, getProducts, type Product } from '@/lib/shopApi';
import ProductCard from './ProductCard';
import { EmptyState, inputClass, Message, primaryButtonClass, secondaryButtonClass } from './UI';

interface Filters {
  search: string;
  category: string;
  sort: string;
  minPrice: string;
  maxPrice: string;
}

export default function StoreCatalog({ initial }: { initial: Filters }) {
  const router = useRouter();
  const [search, setSearch] = useState(initial.search);
  const [appliedSearch, setAppliedSearch] = useState(initial.search);
  const [category, setCategory] = useState(initial.category);
  const [sort, setSort] = useState(initial.sort);
  const [minPrice, setMinPrice] = useState(initial.minPrice);
  const [maxPrice, setMaxPrice] = useState(initial.maxPrice);
  const [categories, setCategories] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [adding, setAdding] = useState('');

  useEffect(() => {
    getCategories()
      .then((result) => setCategories(result.categories))
      .catch(() => setCategories([]));
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getProducts({ search: appliedSearch, category, sort: sort as 'newest' | 'price-asc' | 'price-desc' | 'name', minPrice, maxPrice });
      setProducts(result.products);
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to load products'));
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, category, sort, minPrice, maxPrice]);

  useEffect(() => { void loadProducts(); }, [loadProducts]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setAppliedSearch(search.trim());
  }

  function updateUrl(next: Partial<Filters>) {
    const params = new URLSearchParams();
    const values = { search: appliedSearch, category, sort, minPrice, maxPrice, ...next };
    Object.entries(values).forEach(([key, value]) => { if (value && value !== 'newest') params.set(key, value); });
    router.replace(`/store${params.size ? `?${params.toString()}` : ''}`, { scroll: false });
  }

  async function addToCart(product: Product) {
    const token = getAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setAdding(product.id);
    setError('');
    setMessage('');
    try {
      await addCartItem(token, product.id);
      setMessage(`${product.name} added to your cart.`);
    } catch (caught) {
      setError(errorMessage(caught, 'Unable to add item'));
    } finally {
      setAdding('');
    }
  }

  function clearFilters() {
    setSearch('');
    setAppliedSearch('');
    setCategory('');
    setSort('newest');
    setMinPrice('');
    setMaxPrice('');
    router.replace('/store');
  }

  return (
    <div>
      <form onSubmit={submitSearch} className="mt-8 flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="store-search" className="sr-only">Search products</label>
        <input id="store-search" className={`${inputClass} flex-1`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search names, descriptions, or categories" />
        <button type="submit" className={primaryButtonClass}>Search</button>
      </form>

      <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Category
          <select className={`${inputClass} mt-1.5 normal-case tracking-normal`} value={category} onChange={(event) => { setCategory(event.target.value); updateUrl({ category: event.target.value }); }}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sort by
          <select className={`${inputClass} mt-1.5 normal-case tracking-normal`} value={sort} onChange={(event) => { setSort(event.target.value); updateUrl({ sort: event.target.value }); }}>
            <option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name</option>
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Minimum price
          <input className={`${inputClass} mt-1.5 normal-case tracking-normal`} type="number" min="0" step="0.01" placeholder="0.00" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} onBlur={() => updateUrl({ minPrice })} />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Maximum price
          <input className={`${inputClass} mt-1.5 normal-case tracking-normal`} type="number" min="0" step="0.01" placeholder="Any" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} onBlur={() => updateUrl({ maxPrice })} />
        </label>
        <div className="flex items-end"><button type="button" onClick={clearFilters} className={`${secondaryButtonClass} w-full`}>Clear filters</button></div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{loading ? 'Loading products…' : `${products.length} ${products.length === 1 ? 'product' : 'products'}`}</p>
        <Link href="/cart" className="text-sm font-semibold text-indigo-600 hover:underline">View your cart</Link>
      </div>
      {message && <div className="mt-4"><Message tone="success">{message}</Message></div>}
      {error && <div className="mt-4"><Message>{error}</Message></div>}
      {!loading && products.length === 0 ? <div className="mt-6"><EmptyState title="No products found"><p>Try a different search or clear the filters.</p></EmptyState></div> : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => <div key={product.id} className="flex flex-col"><ProductCard product={product} /><button type="button" disabled={adding === product.id || product.stock === 0} onClick={() => void addToCart(product)} className={`${primaryButtonClass} -mt-1 mb-1 w-full`}>{adding === product.id ? 'Adding…' : product.stock === 0 ? 'Out of stock' : 'Add to cart'}</button></div>)}
        </div>
      )}
      <p className="mt-8 text-xs leading-5 text-slate-500">Prices are shown in Indian rupees (INR). This demonstration store does not process real payments.</p>
    </div>
  );
}
