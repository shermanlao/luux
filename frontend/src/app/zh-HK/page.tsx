import type { Metadata } from 'next';
import Button from '@/components/ui/Button';
import ProductCard from '@/components/products/ProductCard';
import LocaleUrlHead from '@/components/seo/LocaleUrlHead';
import JsonLd from '@/components/seo/JsonLd';
import ShopFacts from '@/components/shop/ShopFacts';
import { loadFeatured, loadSite } from '@/lib/api';
import { buildPageMetadata, organizationJsonLd } from '@/lib/seo';
import { ZH_HK_HOME_DESCRIPTION, ZH_HK_HOME_TITLE, ZH_HK_SITE_COPY } from '@/lib/zh-hk';

const PRODUCT_LINK_PREFIX = '/zh-HK/products';

export async function generateMetadata(): Promise<Metadata> {
  const metadata = buildPageMetadata({
    path: '/zh-HK',
    title: ZH_HK_HOME_TITLE,
    description: ZH_HK_HOME_DESCRIPTION,
    image: '/images/luux-mark.jpg',
    locale: 'zh-HK',
    hreflangEnPath: '/',
    hreflangZhPath: '/zh-HK',
  });
  const { alternates: _alternates, ...withoutAlternates } = metadata;
  const openGraph = metadata.openGraph;
  if (!openGraph) return withoutAlternates;
  const { url: _url, ...openGraphWithoutUrl } = openGraph;
  return { ...withoutAlternates, openGraph: openGraphWithoutUrl };
}

export default async function ZhHomePage() {
  const [{ site }, featured] = await Promise.all([loadSite(), loadFeatured().catch(() => ({ products: [] }))]);
  const products = featured.products || [];

  return (
    <div>
      <LocaleUrlHead path="/zh-HK" />
      <JsonLd data={organizationJsonLd(site)} />
      <section className="relative min-h-[70vh] bg-neutral-900 text-[#f4f0f2]">
        {site.hero_image ? (
          <img
            src={site.hero_image}
            alt="LUUX 現代燈飾"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="relative mx-auto flex min-h-[70vh] w-full flex-col justify-end px-6 pb-16 md:px-10">
          <h1 className="max-w-3xl text-5xl font-semibold md:text-6xl">{ZH_HK_SITE_COPY.hero_heading}</h1>
          <p className="mt-4 max-w-xl text-lg">{ZH_HK_SITE_COPY.hero_subheading}</p>
          <div className="mt-6">
            <Button
              helpKey="home.shop_now"
              href="/zh-HK/collections/pendant"
              className="bg-[#dfd2d7] px-6 py-4 text-[#12080c] hover:bg-[#d4c4cb]"
            >
              {ZH_HK_SITE_COPY.hero_cta_label}
            </Button>
          </div>
        </div>
      </section>

      <section className="w-full px-6 py-12 md:px-10">
        <h2 className="mb-6 text-2xl font-normal">{ZH_HK_SITE_COPY.featured_heading}</h2>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} hrefPrefix={PRODUCT_LINK_PREFIX} />
          ))}
        </div>
      </section>

      <section className="grid w-full gap-10 px-6 py-8 md:grid-cols-2 md:px-10">
        <div>
          <p className="text-lg leading-relaxed text-gray-700">{ZH_HK_SITE_COPY.story_body}</p>
          <div className="mt-4">
            <Button helpKey="home.learn_more" variant="secondary" href="/pages/about-us">
              {ZH_HK_SITE_COPY.learn_more}
            </Button>
          </div>
        </div>
        <div>
          <h2 className="text-2xl">{ZH_HK_SITE_COPY.shop_heading}</h2>
          <p className="mt-4 leading-relaxed text-gray-700">{ZH_HK_SITE_COPY.shop_body}</p>
          <div className="mt-4">
            <Button helpKey="home.learn_more" variant="secondary" href="/zh-HK/collections/pendant">
              {ZH_HK_SITE_COPY.learn_more}
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-16 md:px-10">
        <ShopFacts />
      </section>
    </div>
  );
}