import type { Metadata } from 'next';
import { CategoryExplorer } from '@/components/public/category-explorer';
import { serverApiFetch } from '@/lib/server-api';
import type { Category } from '@/lib/types';

export const metadata: Metadata = { title: 'Waste Categories' };
export const dynamic = 'force-dynamic';

export default async function WasteCategoriesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const categories = await serverApiFetch<Category[]>('/public/categories', { limit: 100 }).catch(() => [] as Category[]);
  return <CategoryExplorer initialCategories={categories} initialSlug={category} />;
}