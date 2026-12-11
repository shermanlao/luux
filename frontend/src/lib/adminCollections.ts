import { adminCollectionCheckboxLabel } from '@shared/collectionHierarchy';
import type { Collection } from './types';

export type AdminCollectionGroup = {
  parent: Collection;
  members: Collection[];
};

/** Top-level parents as section headers; children (and optional parent checkbox) listed underneath. */
export function groupAdminCollections(collections: Collection[]): AdminCollectionGroup[] {
  const parents = collections
    .filter((row) => row.parent_id == null)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const childrenByParent = new Map<number, Collection[]>();
  for (const row of collections) {
    if (row.parent_id == null) continue;
    const list = childrenByParent.get(row.parent_id) || [];
    list.push(row);
    childrenByParent.set(row.parent_id, list);
  }
  for (const list of childrenByParent.values()) {
    list.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }

  const groupedParentIds = new Set(parents.map((row) => row.id));
  const orphans = collections
    .filter((row) => row.parent_id != null && !groupedParentIds.has(row.parent_id))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  const groups = parents.map((parent) => ({
    parent,
    members: [parent, ...(childrenByParent.get(parent.id) || [])],
  }));

  if (orphans.length) {
    groups.push({
      parent: {
        id: 0,
        title: 'Other',
        handle: '',
        description: '',
        image: '',
        sort_order: 9999,
        published: false,
        products_count: 0,
        parent_id: null,
      },
      members: orphans,
    });
  }

  return groups;
}

export function formatAdminCollectionLabel(collection: Collection): string {
  return adminCollectionCheckboxLabel(collection);
}

type AdminCollectionLabelInput = {
  title: string;
  parent_id?: number | null;
  parent?: { title: string } | null;
};

/** Comma-separated collection labels for a product row on the admin list. */
export function formatAdminProductCollectionsCell(collections: AdminCollectionLabelInput[]): string {
  if (!collections.length) return '—';
  return [...collections]
    .map((row) =>
      adminCollectionCheckboxLabel({
        title: row.title,
        parent_id: row.parent_id ?? (row.parent ? -1 : null),
        parent: row.parent,
      })
    )
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    .join(', ');
}