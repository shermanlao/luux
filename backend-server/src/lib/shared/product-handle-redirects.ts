import { buildWwwToApexLocation } from './www-to-apex';
import { BOWLING_PIN_LONG_HANDLE, SCARF_LONG_HANDLE } from './productCatalogMigration';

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
  {
    from:
      'nordic-postmodern-glass-led-pendant-light-luxury-suspension-lamp-for-living-room-kitchen-dining-room-loft-home-decor',
    to: 'oboe-pendant-lamp',
  },
  {
    from:
      'modern-solid-wood-resin-pendant-light-chinese-japanese-nordic-creative-retro-branch-lamp-for-dining-kitchen-island-wooden-lamp',
    to: 'laputa-pendant-lamp',
  },
  {
    from:
      'creative-design-red-line-lamp-restaurant-chandelier-art-kitchen-lamp-tubular-suspension-lamp-led-long-glass-linear-lamp',
    to: 'conduit-pendant-lamp',
  },
  {
    from: BOWLING_PIN_LONG_HANDLE,
    to: 'bowling-pin-pendant-lamp',
  },
  {
    from: SCARF_LONG_HANDLE,
    to: 'scarf-wall-lamp',
  },
  {
    from:
      'modern-color-balloon-ceiling-lights-childrens-bedroom-room-art-lamp-led-lights-for-room-room-decor-suspension-luminaire',
    to: 'balloon-ceiling-lamp',
  },
  {
    from:
      'led-feather-light-modern-minimalist-creative-leaf-shaped-design-lighting-for-living-room-sofa-corridor-bedroom-art-wall-lamp',
    to: 'feather-wall-lamp',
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