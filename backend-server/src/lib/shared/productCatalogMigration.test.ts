import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  migrateCageBodyHtml,
  migrateEggBodyHtml,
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

  it('strip helpers normalize whitespace for Cage plain labels only', () => {
    assert.equal(stripCageDesignerNames('Foscarini Spokes Pendant Lights'), 'Pendant Lights');
  });

  it('leaves Egg body_html unchanged when Akari/Noguchi are absent', () => {
    const eggBody = `<motion class="spec-list">\n<span>Material</span>\n</div>\n<style>\n  .spec-list {\n    max-width: 600px;\n  }\n</style>\n`;
    assert.equal(migrateEggBodyHtml(eggBody), eggBody);
    assert.equal(stripEggDesignerNames(eggBody), eggBody);
  });

  it('strips only Akari/Noguchi from Egg HTML without collapsing whitespace', () => {
    const html = '<p>Akari\n  lamp</p>\n<style>\n  .a { }\n</style>';
    const migrated = migrateEggBodyHtml(html);
    assert.doesNotMatch(migrated, /akari/i);
    assert.match(migrated, /\n/);
    assert.match(migrated, /<style>/);
    assert.equal(migrateEggBodyHtml(migrated), migrated);
  });

  it('detects TBD specs', () => {
    assert.equal(textContainsTbd('<motion>Value: TBD</div>'), true);
    assert.equal(textContainsTbd('<div>Value: 5W</div>'), false);
  });

});