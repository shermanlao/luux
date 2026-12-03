import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildProductHandleRedirectLocation,
  productHandleRedirectTarget,
  PRODUCT_HANDLE_301_REDIRECTS,
} from './product-handle-redirects';
import { buildWwwToApexLocation, publicOriginFromEnv } from './www-to-apex';

describe('product handle 301 redirects', () => {
  const env = publicOriginFromEnv('https://luuxmart.com', undefined);

  it('lists legacy handles with copy-copy paths before other slugs', () => {
    const froms = PRODUCT_HANDLE_301_REDIRECTS.map((row) => row.from);
    assert.equal(froms[0], 'pipe-table-lamp-copy-copy');
    assert.equal(froms[1], 'pipe-table-lamp-copy');
  });

  it('maps old product paths to new paths only for exact slugs', () => {
    assert.equal(
      productHandleRedirectTarget(
        '/products/pipe-table-lamp-copy-copy',
      ),
      '/products/pipe-wall-lamp',
    );
    assert.equal(
      productHandleRedirectTarget('/products/pipe-table-lamp-copy'),
      '/products/pipe-floor-lamp',
    );
    assert.equal(
      productHandleRedirectTarget('/products/floating-smoke-pendant-lamp-copy'),
      '/products/smoke-ceiling-lamp',
    );
    assert.equal(
      productHandleRedirectTarget(
        '/products/foscarini-spokes-iron-birdcage-restaurant-pendant-light-designer-edition-luxury-bar-creative-living-room-pendant-light',
      ),
      '/products/cage-pendant-lamp',
    );
    assert.equal(
      productHandleRedirectTarget(
        '/products/japanese-design-akari-noguchi-yong-table-lamp-rice-paper-standing-lamp-bedroom-home-decor-study-living-room-bar-light-fixtures',
      ),
      '/products/egg-table-lamp',
    );
    assert.equal(
      productHandleRedirectTarget(
        '/products/led-pendant-lights-chandelier-mirror-lamp-home-kitchen-island-dining-living-room',
      ),
      '/products/bowling-pin-pendant-lamp',
    );
    assert.equal(productHandleRedirectTarget('/products/bowling-pin-pendant-lamp'), null);
    assert.equal(productHandleRedirectTarget('/products/pipe-wall-lamp'), null);
    assert.equal(productHandleRedirectTarget('/products/pipe-table-lamp-copy-extra'), null);
    assert.equal(productHandleRedirectTarget('//evil.com'), null);
  });

  it('buildProductHandleRedirectLocation uses env only (301-safe)', () => {
    const location = buildProductHandleRedirectLocation(
      '/products/pipe-table-lamp-copy-copy',
      '?ref=1',
      'www.luuxmart.com',
      'https',
      env,
    );
    assert.equal(location, 'https://luuxmart.com/products/pipe-wall-lamp?ref=1');
    const hostile = buildProductHandleRedirectLocation(
      '/products/pipe-table-lamp-copy',
      '',
      'evil.com',
      'javascript:',
      null,
    );
    assert.equal(hostile, null);
  });

  it('does not build open redirects via path traversal', () => {
    const target = productHandleRedirectTarget('/products/../admin');
    assert.equal(target, null);
    const envLocation = buildWwwToApexLocation('/products/cage-pendant-lamp', '', 'luuxmart.com', 'https', env);
    assert.equal(envLocation, 'https://luuxmart.com/products/cage-pendant-lamp');
  });
});