import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { curatedProductListingDescription, looksLikeSupplierSeoDump } from './product-seo';

describe('product seo helpers', () => {
  it('detects supplier spec dumps', () => {
    const dump =
      'SPECIFICATIONS Base Type : E27 Brand Name : TAONUANSHU Certification : CCC Finish : Polished Chrome';
    assert.equal(looksLikeSupplierSeoDump(dump), true);
  });

  it('returns curated Cage listing copy', () => {
    assert.equal(curatedProductListingDescription({ id: 45 }), 'Iron birdcage-frame pendant lamp with polished chrome finish and E27 base.');
  });
});