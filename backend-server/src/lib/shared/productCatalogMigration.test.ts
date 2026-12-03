import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  migrateCageBodyHtml,
  stripCageDesignerNames,
  stripEggDesignerNames,
  textContainsTbd,
} from './productCatalogMigration';

const CAGE_SNIPPET = `<p><span>Decor Led Hanging Lamp</span>: <span style="color: #333;">Foscarini Spokes</span></p>
<p><span>Foscarini Spokes Pendant Lights</span>: <span style="color: #333;">Bird Cage Luminaire</span></p>`;

describe('productCatalogMigration', () => {
  it('strips Foscarini and Spokes from Cage body rows idempotently', () => {
    const migrated = migrateCageBodyHtml(CAGE_SNIPPET);
    assert.doesNotMatch(migrated, /foscarini/i);
    assert.doesNotMatch(migrated, /spokes/i);
    assert.match(migrated, /Pendant Lights/);
    assert.match(migrated, /Bird Cage Luminaire/);
    assert.doesNotMatch(migrated, /Decor Led Hanging Lamp/);
    assert.equal(migrateCageBodyHtml(migrated), migrated);
  });

  it('strip helpers normalize whitespace', () => {
    assert.equal(stripCageDesignerNames('Foscarini Spokes Pendant Lights'), 'Pendant Lights');
    assert.equal(stripEggDesignerNames('japanese-design-akari-noguchi-yong'), 'japanese-design-yong');
  });

  it('detects TBD specs', () => {
    assert.equal(textContainsTbd('<motion>Value: TBD</div>'), true);
    assert.equal(textContainsTbd('<div>Value: 5W</div>'), false);
  });
});