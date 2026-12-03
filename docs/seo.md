# Storefront SEO

Canonical host is **https://luuxmart.com** (apex). `www` requests are redirected to apex in `frontend/src/middleware.ts`. Legacy locale prefixes (`/fr`, `/ko`, `/zh`, `/en`, `/cn`, and nested paths) **301** to the matching English URL on apex. **`/zh-HK`** and nested paths are served in Traditional Chinese (not redirected).

## Sitemap and robots

- `GET /api/sitemap` (`backend-server/src/lib/sitemapPayload.ts`) returns each URL with `lastModified` from that row’s CMS `updatedAt` / `createdAt` (homepage from site settings).
- `frontend/src/app/sitemap.ts` maps those timestamps into `sitemap.xml` (homepage URL uses a trailing slash) and adds `/zh-HK` routes for the homepage, collections, and featured products.
- `frontend/src/app/robots.ts` allows public pages, disallows `/cart`, `/checkout`, `/account`, `/admin`, `/api/`, and `/search`, and points to `{SITE_ORIGIN}/sitemap.xml`.

## Metadata and schema

Helpers live in `frontend/src/lib/seo.ts`:

- Per-route `generateMetadata` on home, collections, products, CMS pages, and policies (unique titles/descriptions, canonical URLs, Open Graph, Twitter).
- Homepage title/description: `HOME_TITLE_FALLBACK` and `HOME_DESCRIPTION_FALLBACK` in `backend-server/src/lib/shared/home-seo.ts` (applied in `ensureSiteSettings` on boot when CMS values are still generic).
- Homepage canonical / `og:url` use **https://luuxmart.com/** (trailing slash). `pageCanonicalUrl('/')` already returns that string, but the Metadata API strips the slash on emit — `frontend/src/components/seo/HomepageUrlHead.tsx` renders explicit `<link rel="canonical">` and `<meta property="og:url">` on the homepage (see `app/page.tsx`; homepage `generateMetadata` omits those Metadata fields). `/zh-HK` uses `LocaleUrlHead` with canonical `https://luuxmart.com/zh-HK`.
- English/Chinese hreflang alternates on the homepage, collections, and featured product pages (`buildPageMetadata` `hreflangEnPath` / `hreflangZhPath`).
- Product listing descriptions use curated copy for supplier-dump bodies (e.g. Cage id 45) and avoid leading with replica + price in meta (`product-seo.ts`, `productListingDescription`).
- `/search` uses `noindex, nofollow` metadata.
- `Organization` JSON-LD on the homepage; `Product` + `BreadcrumbList` on product pages. Product JSON-LD omits invalid Shopify option strings as `sku` (`jsonld-sku.ts`).
- Cart, checkout, and account layouts set `robots: noindex`.

## Redirects

`frontend/next.config.ts` permanent redirects include `/about`, `/contact`, `/shipping`, stale product handles, and the Shooting Star slug cleanup. Bowling Pin typo slug **308**s to `/products/bowling-pin-pendant-lamp`. Long legacy product handles (featured set, Cage, Egg, Pipe, Smoke, etc.) **301** in `frontend/src/middleware.ts` via `backend-server/src/lib/shared/product-handle-redirects.ts` (one hop to short handles; canonical `/products/bowling-pin-pendant-lamp` does not redirect). Renamed Cage/Egg upload filenames **301** via `product-image-upload-redirects.ts` on `/uploads/products/*`. `/favicon.ico` rewrites to `/images/luux-mark.jpg`.

## IndexNow (Bing)

- Key file: `frontend/public/{INDEXNOW_KEY}.txt` (default key `8f3a2c1b9e4d7046a5b8c3d2e1f0a9b`, overridable via `INDEXNOW_KEY`).
- After each API boot on production (`SITE_ORIGIN` contains `luuxmart.com`), `backend-server/src/lib/shared/indexnow.ts` POSTs the sitemap URL and each sitemap path to `https://api.indexnow.org/indexnow`. HTTP **200** or **202** means the submission was received (not that URLs are indexed). Set `INDEXNOW_DISABLE=1` to skip.

## Boot migrations

`ensureSiteSettings` removes generic Threads/Pinterest homepages, fixes a bare Instagram root URL to `luuxlighting`, sets homepage SEO title/description when still generic, and maps stale Bowling Pin featured handles to `bowling-pin-pendant-lamp`.

`ensureProductCatalogMigrations` renames short handles for the featured set, Cage, Egg, Pipe wall/floor, and Smoke ceiling; strips trailing `.spec-list` `<style>` blocks from `body_html` (shared CSS in `globals.css`); renames Cage/Egg product image files and `image.src`; strips Foscarini/Spokes from Cage `body_html`; adds Egg to the Table Lamp collection; syncs `site.featured_handles` to published featured products.

Legal policy HTML migrations are documented in [Policy content migration](policy-content-migration.md).