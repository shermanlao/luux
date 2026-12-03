import { buildWwwToApexLocation } from './www-to-apex';

/** Old product path segments → new handle. Longer/more-specific paths must be listed first. */
export const PRODUCT_HANDLE_301_REDIRECTS: ReadonlyArray<{ from: string; to: string }> = [
  {
    from: 'pipe-table-lamp-copy-copy',
    to: 'pipe-wall-lamp',
  },
  {
    from: 'pipe-table-lamp-copy',
    to: 'pipe-floor-lamp',
  },
  {
    from: 'floating-smoke-pendant-lamp-copy',
    to: 'smoke-ceiling-lamp',
  },
  {
    from:
      'foscarini-spokes-iron-birdcage-restaurant-pendant-light-designer-edition-luxury-bar-creative-living-room-pendant-light',
    to: 'cage-pendant-lamp',
  },
  {
    from:
      'japanese-design-akari-noguchi-yong-table-lamp-rice-paper-standing-lamp-bedroom-home-decor-study-living-room-bar-light-fixtures',
    to: 'egg-table-lamp',
  },
] as const;

const PRODUCT_PREFIX = '/products/';

export function productHandleRedirectTarget(pathname: string): string | null {
  if (!pathname.startsWith(PRODUCT_PREFIX)) return null;
  const slug = pathname.slice(PRODUCT_PREFIX.length);
  if (!slug || slug.includes('/')) return null;
  for (const row of PRODUCT_HANDLE_301_REDIRECTS) {
    if (slug === row.from) return `${PRODUCT_PREFIX}${row.to}`;
  }
  return null;
}

/** Safe 301 Location for legacy product handles (not Next config 308). */
export function buildProductHandleRedirectLocation(
  pathname: string,
  search: string,
  requestHost: string,
  forwardedProto: string | null,
  envOrigin: string | null,
  siteOrigin?: string,
  nextPublicSiteUrl?: string,
): string | null {
  const target = productHandleRedirectTarget(pathname);
  if (!target) return null;
  const apex = requestHost.replace(/:\d+$/, '').toLowerCase();
  return buildWwwToApexLocation(
    target,
    search,
    apex,
    forwardedProto,
    envOrigin,
    siteOrigin,
    nextPublicSiteUrl,
  );
}