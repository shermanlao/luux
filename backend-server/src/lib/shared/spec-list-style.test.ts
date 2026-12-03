import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { stripTrailingSpecListStyle } from './spec-list-style';

describe('stripTrailingSpecListStyle', () => {
  it('leaves body byte-for-byte when no style block is present', () => {
    const body = `<div class="spec-list">\n<span>Material</span>\n</div>\n`;
    assert.equal(stripTrailingSpecListStyle(body), body);
  });

  it('removes only the trailing spec-list style and preserves newlines', () => {
    const body = `<div class="spec-list">\n<span>Material</span>\n</div>\n<style>\n  .spec-list {\n    max-width: 600px;\n  }\n</style>\n`;
    const migrated = stripTrailingSpecListStyle(body);
    assert.doesNotMatch(migrated, /<style>/);
    assert.match(migrated, /\n/);
    assert.equal(migrated, `<div class="spec-list">\n<span>Material</span>\n</div>\n\n`);
    assert.equal(stripTrailingSpecListStyle(migrated), migrated);
  });

  it('strips trailing style when body ends at </style> with no following </div>', () => {
    const body = `<div class="spec-list">\n<span>Material</span>\n</div>\n<style>\n  .spec-list {\n    max-width: 600px;\n  }\n</style>`;
    const migrated = stripTrailingSpecListStyle(body);
    assert.doesNotMatch(migrated, /<style>/);
    assert.equal(migrated, `<div class="spec-list">\n<span>Material</span>\n</div>\n`);
    assert.equal(stripTrailingSpecListStyle(migrated), migrated);
  });

  it('removes style but keeps closing </div> from productImport wrap', () => {
    const body = `<div class="spec-list">\n<p><span>Material</span></p>\n<style>\n  .spec-list {\n    max-width: 600px;\n  }\n</style>\n\n\n</div>\n`;
    const migrated = stripTrailingSpecListStyle(body);
    assert.doesNotMatch(migrated, /<style>/);
    assert.match(migrated, /\n\n\n<\/div>\n$/);
    assert.equal(
      migrated,
      `<div class="spec-list">\n<p><span>Material</span></p>\n\n\n\n</div>\n`,
    );
    assert.equal(stripTrailingSpecListStyle(migrated), migrated);
  });

  it('removes style with single newline before closing </div>', () => {
    const body = `<div class="spec-list">\n<span>Wattage</span>\n<style>\n  .spec-list {\n    max-width: 600px;\n  }\n</style>\n</div>`;
    const migrated = stripTrailingSpecListStyle(body);
    assert.equal(migrated, `<div class="spec-list">\n<span>Wattage</span>\n\n</div>`);
    assert.equal(stripTrailingSpecListStyle(migrated), migrated);
  });
});