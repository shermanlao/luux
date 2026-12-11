import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ProductPageContent from '@/components/products/ProductPageContent';
import { loadProduct } from '@/lib/api';
import { buildPageMetadata, productListingDescription } from '@/lib/seo';
import { isFeaturedProductHandle } from '@shared/featured-products';

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  if (!isFeaturedProductHandle(handle)) return {};
  try {
    const { product } = await loadProduct(handle);
    const description = productListingDescription(product);
    const image = product.images[0]?.src;
    return buildPageMetadata({
      path: `/zh-HK/products/${handle}`,
      title: product.title,
      description,
      image,
      locale: 'zh-HK',
      hreflangEnPath: `/products/${handle}`,
      hreflangZhPath: `/zh-HK/products/${handle}`,
    });
  } catch {
    return {};
  }
}

export default async function ZhProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (!isFeaturedProductHandle(handle)) {
    permanentRedirect(`/products/${handle}`);
  }
  try {
    const { product } = await loadProduct(handle);
    return <ProductPageContent product={product} localePrefix="/zh-HK" />;
  } catch {
    notFound();
  }
}