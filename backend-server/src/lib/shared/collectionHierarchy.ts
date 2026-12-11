export const LIGHTING_PARENT_HANDLE = 'lighting';
export const FURNITURE_PARENT_HANDLE = 'furniture';

export const LIGHTING_CHILD_HANDLES = ['ceiling', 'floor', 'pendant', 'table-lamp', 'wall'] as const;

export const LIGHTING_PARENT_TITLE = 'LIGHTING';
export const FURNITURE_PARENT_TITLE = 'FURNITURE';

export const FURNITURE_CHILD_SPECS = [
  { title: 'TABLE', handle: 'table' },
  { title: 'CHAIR', handle: 'chair' },
] as const;

/** Admin checkbox label: top-level parent title only, or `PARENT / CHILD`. */
export function adminCollectionCheckboxLabel(collection: {
  title: string;
  parent_id: number | null;
  parent?: { title: string } | null;
}): string {
  if (collection.parent_id == null) return collection.title;
  if (collection.parent?.title) return `${collection.parent.title} / ${collection.title}`;
  return collection.title;
}

export type AdminCollectionFilterRef = {
  id: number;
  parent_id: number | null;
};

export type ProductCollectionFilterRef = {
  id: number;
  parent?: { id: number } | null;
};

/**
 * Admin product list collection filter. Exact match for a child collection.
 * For a top-level parent, includes products assigned to that parent or any of its children.
 */
export function productMatchesAdminCollectionFilter(
  productCollections: ProductCollectionFilterRef[],
  filterCollectionId: number,
  catalog: AdminCollectionFilterRef[]
): boolean {
  const filterRow = catalog.find((row) => row.id === filterCollectionId);
  if (!filterRow) return false;
  const filterIsParent = filterRow.parent_id == null;
  return productCollections.some((row) => {
    if (row.id === filterCollectionId) return true;
    if (filterIsParent && row.parent?.id === filterCollectionId) return true;
    return false;
  });
}

export type CollectionParentRef = {
  id: number;
  parent_id: number | null;
};

export type CollectionParentError =
  | 'parent_not_found'
  | 'self_parent'
  | 'parent_not_top_level'
  | 'has_child_collections'
  | 'child_cannot_have_children';

export function normalizeParentId(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export function validateCollectionParentAssignment(input: {
  collectionId?: number;
  parentId: number | null;
  parent?: CollectionParentRef | null;
  childCollectionCount: number;
}): CollectionParentError | null {
  const { collectionId, parentId, parent, childCollectionCount } = input;
  if (parentId == null) return null;
  if (collectionId != null && parentId === collectionId) return 'self_parent';
  if (!parent) return 'parent_not_found';
  if (parent.parent_id != null) return 'parent_not_top_level';
  if (childCollectionCount > 0) return 'has_child_collections';
  return null;
}

export function collectionIsPubliclyVisible(
  row: { published: boolean; parent_id?: number | null },
  parent?: { published: boolean } | null
): boolean {
  if (!row.published) return false;
  if (row.parent_id != null && parent && !parent.published) return false;
  return true;
}

export type CollectionNode<T> = T & { children: CollectionNode<T>[] };

function plainCollectionRow<T extends { id: number; parent_id: number | null }>(row: T): T {
  const maybeModel = row as unknown as { get?: (opts: { plain: boolean }) => T };
  if (row && typeof maybeModel.get === 'function') {
    return maybeModel.get({ plain: true });
  }
  return row;
}

export function buildCollectionTree<T extends { id: number; parent_id: number | null }>(
  rows: T[]
): CollectionNode<T>[] {
  const plainRows = rows.map((row) => plainCollectionRow(row));
  const byParent = new Map<number | null, T[]>();
  for (const row of plainRows) {
    const key = row.parent_id ?? null;
    const list = byParent.get(key);
    if (list) list.push(row);
    else byParent.set(key, [row]);
  }
  function attach(parentId: number | null): CollectionNode<T>[] {
    return (byParent.get(parentId) || []).map((row) => ({
      ...row,
      children: attach(row.id),
    }));
  }
  return attach(null);
}

export type CollectionBreadcrumbLink = { title: string; handle: string };

export function pickProductCollectionTrail(
  collections: Array<{
    title: string;
    handle: string;
    parent?: CollectionBreadcrumbLink | null;
  }>
): CollectionBreadcrumbLink[] {
  const withParent = collections.filter((row) => row.parent);
  if (!withParent.length) return [];
  const chosen = [...withParent].sort((a, b) => a.handle.localeCompare(b.handle))[0];
  if (!chosen.parent) return [];
  return [chosen.parent, { title: chosen.title, handle: chosen.handle }];
}