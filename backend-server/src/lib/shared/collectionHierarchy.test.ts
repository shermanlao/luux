import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminCollectionCheckboxLabel,
  buildCollectionTree,
  collectionIsPubliclyVisible,
  pickProductCollectionTrail,
  productMatchesAdminCollectionFilter,
  validateCollectionParentAssignment,
} from './collectionHierarchy';

test('validateCollectionParentAssignment enforces two levels', () => {
  assert.equal(
    validateCollectionParentAssignment({
      collectionId: 2,
      parentId: 2,
      parent: { id: 2, parent_id: null },
      childCollectionCount: 0,
    }),
    'self_parent'
  );
  assert.equal(
    validateCollectionParentAssignment({
      collectionId: 5,
      parentId: 4,
      parent: { id: 4, parent_id: 3 },
      childCollectionCount: 0,
    }),
    'parent_not_top_level'
  );
  assert.equal(
    validateCollectionParentAssignment({
      collectionId: 1,
      parentId: 9,
      parent: { id: 9, parent_id: null },
      childCollectionCount: 2,
    }),
    'has_child_collections'
  );
  assert.equal(
    validateCollectionParentAssignment({
      parentId: 9,
      parent: { id: 9, parent_id: null },
      childCollectionCount: 0,
    }),
    null
  );
});

test('collectionIsPubliclyVisible hides children of unpublished parents', () => {
  assert.equal(collectionIsPubliclyVisible({ published: true, parent_id: 2 }, { published: false }), false);
  assert.equal(collectionIsPubliclyVisible({ published: true, parent_id: null }), true);
  assert.equal(collectionIsPubliclyVisible({ published: false, parent_id: null }), false);
});

test('productMatchesAdminCollectionFilter matches child exactly and parent with children', () => {
  const catalog = [
    { id: 1, parent_id: null },
    { id: 2, parent_id: 1 },
    { id: 3, parent_id: null },
    { id: 4, parent_id: 3 },
  ];
  const inLightingTable = [{ id: 2, parent: { id: 1 } }];
  const inFurnitureTable = [{ id: 4, parent: { id: 3 } }];
  const inBoth = [...inLightingTable, ...inFurnitureTable];

  assert.equal(productMatchesAdminCollectionFilter(inLightingTable, 2, catalog), true);
  assert.equal(productMatchesAdminCollectionFilter(inFurnitureTable, 2, catalog), false);
  assert.equal(productMatchesAdminCollectionFilter(inBoth, 2, catalog), true);
  assert.equal(productMatchesAdminCollectionFilter(inLightingTable, 1, catalog), true);
  assert.equal(productMatchesAdminCollectionFilter(inFurnitureTable, 1, catalog), false);
  assert.equal(productMatchesAdminCollectionFilter([{ id: 1, parent: null }], 1, catalog), true);
  assert.equal(productMatchesAdminCollectionFilter(inLightingTable, 3, catalog), false);
});

test('adminCollectionCheckboxLabel distinguishes duplicate TABLE titles', () => {
  assert.equal(
    adminCollectionCheckboxLabel({
      title: 'TABLE',
      parent_id: 1,
      parent: { title: 'LIGHTING' },
    }),
    'LIGHTING / TABLE'
  );
  assert.equal(
    adminCollectionCheckboxLabel({
      title: 'TABLE',
      parent_id: 7,
      parent: { title: 'FURNITURE' },
    }),
    'FURNITURE / TABLE'
  );
  assert.equal(
    adminCollectionCheckboxLabel({ title: 'LIGHTING', parent_id: null }),
    'LIGHTING'
  );
});

test('buildCollectionTree groups by parent_id', () => {
  const tree = buildCollectionTree([
    { id: 1, title: 'LIGHTING', parent_id: null },
    { id: 2, title: 'CEILING', parent_id: 1 },
    { id: 3, title: 'FURNITURE', parent_id: null },
  ] as Array<{ id: number; title: string; parent_id: number | null }>);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].children.length, 1);
  assert.equal(tree[0].children[0].title, 'CEILING');
});

test('pickProductCollectionTrail prefers a child collection with parent', () => {
  const trail = pickProductCollectionTrail([
    { title: 'WALL', handle: 'wall', parent: { title: 'LIGHTING', handle: 'lighting' } },
    { title: 'CEILING', handle: 'ceiling', parent: { title: 'LIGHTING', handle: 'lighting' } },
  ]);
  assert.deepEqual(trail, [
    { title: 'LIGHTING', handle: 'lighting' },
    { title: 'CEILING', handle: 'ceiling' },
  ]);
});