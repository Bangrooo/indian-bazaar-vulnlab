import Link from 'next/link';
import { money, type Product } from '@/lib/shopApi';
import { Rating } from './UI';

export default function ProductCard({ product }: { product: Product }) {
  const average = product.averageRating ?? 0;
  const count = product.reviewCount ?? 0;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug || product.id}`} className="block aspect-[4/3] overflow-hidden bg-slate-100" aria-label={`View ${product.name}`}>
        {product.imageUrl ? (
          // Local demo artwork keeps the storefront self-contained.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-100 text-indigo-300">
            <svg viewBox="0 0 64 64" className="h-20 w-20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M14 22h36l-3 30H17l-3-30Z" /><path d="M24 22v-5a8 8 0 0 1 16 0v5" /></svg>
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">{product.category}</p>
        <h3 className="mt-2 text-lg font-semibold text-slate-950"><Link href={`/products/${product.slug || product.id}`} className="hover:text-indigo-600">{product.name}</Link></h3>
        <div className="mt-2"><Rating average={average} count={count} compact /></div>
        <p className="mt-3 line-clamp-2 flex-1 text-sm leading-6 text-slate-600">{product.description}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-lg font-bold text-slate-950">{money(product.priceCents)}</span>
          <Link href={`/products/${product.slug || product.id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-600 hover:text-indigo-600">View product</Link>
        </div>
      </div>
    </article>
  );
}
