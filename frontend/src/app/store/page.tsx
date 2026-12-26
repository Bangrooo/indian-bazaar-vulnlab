import type { Metadata } from 'next';
import StoreCatalog from '@/components/StoreCatalog';
import { PageHeader } from '@/components/UI';

export const metadata: Metadata = { title: 'Shop — Indian Bazaar' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function value(params: Record<string, string | string[] | undefined>, key: string): string {
  const entry = params[key];
  return Array.isArray(entry) ? entry[0] ?? '' : entry ?? '';
}

export default async function StorePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const initial = {
    search: value(params, 'search'),
    category: value(params, 'category'),
    sort: value(params, 'sort') || 'newest',
    minPrice: value(params, 'minPrice'),
    maxPrice: value(params, 'maxPrice'),
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader eyebrow="The collection" title="Shop Indian Bazaar" description="Browse Indian groceries, spices, pickles, and handloom pieces. Filter the collection to find exactly what you need." />
      <StoreCatalog initial={initial} />
    </div>
  );
}
