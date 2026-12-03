/** Published featured homepage products (short canonical handles after catalog migrations). */
export const FEATURED_PRODUCT_SHORT_HANDLES = [
  'oboe-pendant-lamp',
  'laputa-pendant-lamp',
  'conduit-pendant-lamp',
  'bowling-pin-pendant-lamp',
  'smoke-ceiling-lamp',
  'scarf-wall-lamp',
  'balloon-ceiling-lamp',
  'feather-wall-lamp',
] as const;

export type FeaturedProductHandle = (typeof FEATURED_PRODUCT_SHORT_HANDLES)[number];

export function isFeaturedProductHandle(handle: string): handle is FeaturedProductHandle {
  return (FEATURED_PRODUCT_SHORT_HANDLES as readonly string[]).includes(handle);
}