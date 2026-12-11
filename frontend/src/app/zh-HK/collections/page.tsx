import type { Metadata } from 'next';
import { HelpLink } from '@/components/admin/HelpButton';
import { loadCollections } from '@/lib/api';
import { buildPageMetadata } from '@/lib/seo';
import { ZH_HK_BREADCRUMB_COLLECTIONS, ZH_HK_COLLECTION_DESCRIPTIONS, ZH_HK_HOME_DESCRIPTION } from '@/lib/zh-hk';

export const metadata: Metadata = buildPageMetadata({
  path: '/zh-HK/collections',
  title: '燈飾系列 — LUUX',
  description: ZH_HK_COLLECTION_DESCRIPTIONS.all || ZH_HK_HOME_DESCRIPTION,
  locale: 'zh-HK',
  hreflangEnPath: '/collections',
  hreflangZhPath: '/zh-HK/collections',
});

export default async function ZhCollectionsIndexPage() {
  const collections = await loadCollections();
  return (
    <div className="w-full px-6 py-10 md:px-10">
      <h1 className="text-5xl font-normal">{ZH_HK_BREADCRUMB_COLLECTIONS}</h1>
      <div className="mt-10 space-y-12">
        {collections.map((parent) => (
          <section key={parent.id}>
            <HelpLink helpKey="nav.shop" href={`/zh-HK/collections/${parent.handle}`} className="inline-block">
              <h2 className="text-2xl tracking-widest">{parent.title}</h2>
              <p className="mt-1 text-sm text-gray-500">{parent.products_count} products</p>
            </HelpLink>
            <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {(parent.children || []).map((collection) => (
                <HelpLink
                  key={collection.id}
                  helpKey="nav.shop"
                  href={`/zh-HK/collections/${collection.handle}`}
                  className="block"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-md bg-gray-100">
                    {collection.image ? (
                      <img src={collection.image} alt={collection.title} className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-lg tracking-widest">{collection.title}</h3>
                  <p className="text-sm text-gray-500">{collection.products_count} products</p>
                </HelpLink>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}