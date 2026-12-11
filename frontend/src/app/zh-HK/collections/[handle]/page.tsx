import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/products/ProductCard';
import JsonLd from '@/components/seo/JsonLd';
import { loadCollection } from '@/lib/api';
import { breadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { collectionBreadcrumbItems } from '@/lib/collections';
import {
  ZH_HK_BREADCRUMB_COLLECTIONS,
  ZH_HK_BREADCRUMB_HOME,
  ZH_HK_COLLECTION_DESCRIPTIONS,
  ZH_HK_COLLECTION_LABEL,
} from '@/lib/zh-hk';

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  try {
    const { collection } = await loadCollection(handle);
    const zhDesc = ZH_HK_COLLECTION_DESCRIPTIONS[handle] || collectionDescriptionFallback(collection.title);
    return buildPageMetadata({
      path: `/zh-HK/collections/${handle}`,
      title: `${collection.title} — LUUX`,
      description: zhDesc,
      image: collection.image || undefined,
      locale: 'zh-HK',
      hreflangEnPath: `/collections/${handle}`,
      hreflangZhPath: `/zh-HK/collections/${handle}`,
    });
  } catch {
    return {};
  }
}

function collectionDescriptionFallback(title: string): string {
  return `${title} — LUUX 香港燈飾系列。`;
}

export default async function ZhCollectionPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  try {
    const { collection, products } = await loadCollection(handle);
    return (
      <div className="w-full px-6 py-10 md:px-10">
        <JsonLd
          data={breadcrumbJsonLd(
            collectionBreadcrumbItems(
              collection,
              { home: ZH_HK_BREADCRUMB_HOME, collections: ZH_HK_BREADCRUMB_COLLECTIONS },
              '/zh-HK'
            )
          )}
        />
        <p className="text-xs tracking-widest text-gray-500">{ZH_HK_COLLECTION_LABEL}</p>
        <h1 className="mt-2 text-3xl">{collection.title}</h1>
        {collection.description ? (
          <div
            className="prose-luux mt-4 max-w-3xl text-gray-700"
            dangerouslySetInnerHTML={{ __html: collection.description }}
          />
        ) : null}
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} hrefPrefix="/zh-HK/products" />
          ))}
        </div>
      </div>
    );
  } catch {
    notFound();
  }
}