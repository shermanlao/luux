import { buildWwwToApexLocation } from './www-to-apex';

/** Old public upload filename prefixes → new prefixes after Cage/Egg image renames. */
export const PRODUCT_UPLOAD_PREFIX_REDIRECTS: ReadonlyArray<{ from: string; to: string }> = [
  {
    from:
      'foscarini-spokes-iron-birdcage-restaurant-pendant-light-designer-edition-luxury-bar-creative-living-room-pendant-light-',
    to: 'cage-pendant-lamp-',
  },
  {
    from:
      'japanese-design-akari-noguchi-yong-table-lamp-rice-paper-standing-lamp-bedroom-home-decor-study-living-room-bar-light-fixtures-',
    to: 'egg-table-lamp-',
  },
] as const;

const UPLOAD_PREFIX = '/uploads/products/';

export function productUploadRedirectTarget(pathname: string): string | null {
  if (!pathname.startsWith(UPLOAD_PREFIX)) return null;
  const filename = pathname.slice(UPLOAD_PREFIX.length);
  if (!filename || filename.includes('/')) return null;
  for (const row of PRODUCT_UPLOAD_PREFIX_REDIRECTS) {
    if (filename.startsWith(row.from)) {
      return `${UPLOAD_PREFIX}${row.to}${filename.slice(row.from.length)}`;
    }
  }
  return null;
}

export function buildProductUploadRedirectLocation(
  pathname: string,
  search: string,
  requestHost: string,
  forwardedProto: string | null,
  envOrigin: string | null,
  siteOrigin?: string,
  nextPublicSiteUrl?: string,
): string | null {
  const target = productUploadRedirectTarget(pathname);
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