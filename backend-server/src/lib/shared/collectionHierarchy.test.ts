import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCollectionTree,
  collectionIsPubliclyVisible,
  pickProductCollectionTrail,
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

test('buildCollectionTree groups by parent_id', () => {
  const tree = buildCollectionTree([
    { id: 1, title: 'Lighting', parent_id: null },
    { id: 2, title: 'CEILING', parent_id: 1 },
    { id: 3, title: 'Furniture', parent_id: null },
  ] as Array<{ id: number; title: string; parent_id: number | null }>);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].children.length, 1);
  assert.equal(tree[0].children[0].title, 'CEILING');
});

test('pickProductCollectionTrail prefers a child collection with parent', () => {
  const trail = pickProductCollectionTrail([
    { title: 'WALL', handle: 'wall', parent: { title: 'Lighting', handle: 'lighting' } },
    { title: 'CEILING', handle: 'ceiling', parent: { title: 'Lighting', handle: 'lighting' } },
  ]);
  assert.deepEqual(trail, [
    { title: 'Lighting', handle: 'lighting' },
    { title: 'CEILING', handle: 'ceiling' },
  ]);
});