import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isZhHkLocalePath, stripLocalePrefix } from './locale-prefix';

describe('stripLocalePrefix', () => {
  const cases: Array<[string, string]> = [
    ['/fr', '/'],
    ['/fr/', '/'],
    ['/fr/collections/all', '/collections/all'],
    ['/ko/cart', '/cart'],
    ['/zh', '/'],
    ['/en', '/'],
    ['/cn', '/'],
  ];

  for (const [input, expected] of cases) {
    it(`maps ${input} → ${expected}`, () => {
      assert.equal(stripLocalePrefix(input), expected);
    });
  }

  it('leaves zh-HK paths to dedicated routes (no 301 strip)', () => {
    assert.equal(stripLocalePrefix('/zh-HK'), null);
    assert.equal(stripLocalePrefix('/zh-HK/collections/pendant'), null);
    assert.equal(isZhHkLocalePath('/zh-HK'), true);
    assert.equal(isZhHkLocalePath('/zh-HK/products/oboe-pendant-lamp'), true);
    assert.equal(isZhHkLocalePath('/collections/pendant'), false);
  });

  it('returns null when no locale prefix is present', () => {
    assert.equal(stripLocalePrefix('/cart'), null);
    assert.equal(stripLocalePrefix('/collections/all'), null);
    assert.equal(stripLocalePrefix('/'), null);
  });

  it('rejects protocol-relative or absolute-looking remainder paths', () => {
    assert.equal(stripLocalePrefix('/fr//evil.com'), null);
    assert.equal(stripLocalePrefix('/ko/https://evil.com'), null);
    assert.equal(stripLocalePrefix('/en/..%2fadmin'), null);
  });
});