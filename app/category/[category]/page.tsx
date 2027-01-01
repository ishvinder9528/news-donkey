import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FeedSection, pageParam } from "@/components/news/feed-section";
import { PageHeader } from "@/components/news/page-header";
import { Loading, Reveal } from "@/components/news/reveal";
import { GridSkeleton } from "@/components/news/skeletons";
import { CATEGORY_META, isCategory } from "@/config/categories";
import { CATEGORIES, type Category } from "@/types/news";

type Props = PageProps<"/category/[category]">;

export const generateStaticParams = () => CATEGORIES.map((category) => ({ category }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const { label, description } = CATEGORY_META[category];
  return {
    title: `${label} news`,
    description,
    alternates: { canonical: `/category/${category}` },
    openGraph: { title: `${label} news`, description, url: `/category/${category}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const { label, description } = CATEGORY_META[category];
  return (
    <div className="page-width">
      <PageHeader title={label} category={category} live>{description}</PageHeader>
      <Suspense fallback={<Loading><GridSkeleton /></Loading>}>
        <Reveal><Feed category={category} searchParams={searchParams} /></Reveal>
      </Suspense>
    </div>
  );
}

async function Feed({ category, searchParams }: { category: Category; searchParams: Props["searchParams"] }) {
  const { page } = await searchParams;
  return <FeedSection basePath={`/category/${category}`} category={category} page={pageParam(page)} />;
}
