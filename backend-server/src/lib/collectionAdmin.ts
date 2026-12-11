import Collection from '../models/Collection';
import {
  normalizeParentId,
  validateCollectionParentAssignment,
  type CollectionParentError,
} from './shared/collectionHierarchy';

const PARENT_ERROR_MESSAGES: Record<CollectionParentError, string> = {
  parent_not_found: 'Parent collection was not found.',
  self_parent: 'A collection cannot be its own parent.',
  parent_not_top_level: 'Parent must be a top-level collection.',
  has_child_collections: 'Collections with subcategories cannot be moved under another parent.',
  child_cannot_have_children: 'Subcategories cannot have their own subcategories.',
};

export function parentValidationMessage(code: CollectionParentError): string {
  return PARENT_ERROR_MESSAGES[code];
}

export async function validateCollectionParentChange(
  collectionId: number | undefined,
  parentIdRaw: unknown
): Promise<{ parentId: number | null; error: CollectionParentError | null }> {
  const parentId = normalizeParentId(parentIdRaw);
  if (parentId == null) return { parentId: null, error: null };

  const parent = await Collection.findByPk(parentId);
  const childCollectionCount =
    collectionId != null ? await Collection.count({ where: { parent_id: collectionId } }) : 0;

  const error = validateCollectionParentAssignment({
    collectionId,
    parentId,
    parent: parent ? { id: parent.id, parent_id: parent.parent_id } : null,
    childCollectionCount,
  });

  return { parentId, error };
}