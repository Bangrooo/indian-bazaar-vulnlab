import type { Metadata } from 'next';
import OrderConfirmation from '@/components/OrderConfirmation';

export const metadata: Metadata = { title: 'Order confirmation — Indian Bazaar' };

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const entry = params.order;
  const orderId = Array.isArray(entry) ? entry[0] ?? '' : entry ?? '';
  return <OrderConfirmation orderId={orderId} />;
}
