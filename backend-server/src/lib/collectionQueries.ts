import { Op } from 'sequelize';
import Collection from '../models/Collection';
import Product from '../models/Product';
import ProductCollection from '../models/ProductCollection';
import {
  buildCollectionTree,
  collectionIsPubliclyVisible,
  type CollectionNode,
} from './shared/collectionHierarchy';
import { PRODUCT_INCLUDE, serializeCollection } from './serialize';

type CollectionRow = Collection & {
  parent?: Collection | null;
  children?: Collection[];
  products?: Product[];
};

async function loadAllCollectionsWithRelations(): Promise<CollectionRow[]> {
  return Collection.findAll({
    include: [
      { association: 'parent', required: false },
      { association: 'products', attributes: ['id'], required: false },
    ],
    order: [
      ['sort_order', 'ASC'],
      ['id', 'ASC'],
    ],
  }) as Promise<CollectionRow[]>;
}

export async function publicCollectionRows(): Promise<CollectionRow[]> {
  const rows = await loadAllCollectionsWithRelations();
  return rows.filter((row) => collectionIsPubliclyVisible(row, row.parent || null));
}

export async function publicCollectionTree(): Promise<CollectionNode<CollectionRow>[]> {
  const visible = await publicCollectionRows();
  return buildCollectionTree(visible);
}

async function distinctPublishedProductIds(collectionIds: number[]): Promise<number[]> {
  if (!collectionIds.length) return [];
  const links = await ProductCollection.findAll({
    where: { collection_id: { [Op.in]: collectionIds } },
    attributes: ['product_id'],
  });
  const ids = [...new Set(links.map((row) => row.product_id))];
  if (!ids.length) return [];
  const published = await Product.findAll({
    where: { id: { [Op.in]: ids }, published: true },
    attributes: ['id'],
  });
  return published.map((row) => row.id);
}

export async function aggregatedProductCountForCollection(
  collection: Collection,
  children: Collection[]
): Promise<number> {
  const ids = [collection.id, ...children.map((row) => row.id)];
  const productIds = await distinctPublishedProductIds(ids);
  return productIds.length;
}

export async function loadPublicCollectionByHandle(handle: string): Promise<{
  collection: CollectionRow;
  products: Product[];
  childCollections: Collection[];
} | null> {
  const collection = (await Collection.findOne({
    where: { handle },
    include: [
      { association: 'parent', required: false },
      { association: 'children', required: false },
    ],
  })) as CollectionRow | null;
  if (!collection) return null;
  if (!collectionIsPubliclyVisible(collection, collection.parent || null)) return null;

  const children = (collection.children || []).filter((row) =>
    collectionIsPubliclyVisible(row, collection)
  );
  const isParent = collection.parent_id == null;
  const collectionIds = isParent ? [collection.id, ...children.map((row) => row.id)] : [collection.id];
  const productIds = await distinctPublishedProductIds(collectionIds);
  if (!productIds.length) {
    return { collection, products: [], childCollections: children };
  }
  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds }, published: true },
    include: PRODUCT_INCLUDE,
    order: [['title', 'ASC']],
  });
  return { collection, products, childCollections: children };
}

export async function publishedCollectionsForSitemap(): Promise<Collection[]> {
  const rows = await publicCollectionRows();
  return rows;
}

async function serializePublicTreeNode(node: CollectionNode<CollectionRow>, withCounts: boolean) {
  const childRows = node.children || [];
  const children = await Promise.all(
    childRows.map(async (child) => {
      const childRow = child as CollectionRow;
      const count = withCounts
        ? (await distinctPublishedProductIds([child.id])).length
        : childRow.products?.length ?? 0;
      return serializeCollection(child, count);
    })
  );
  const parentCount = withCounts
    ? await aggregatedProductCountForCollection(node, childRows)
    : node.products?.length ?? 0;
  return serializeCollection(node, parentCount, { children });
}

export async function serializePublicCollectionTree(withCounts: boolean) {
  const tree = await publicCollectionTree();
  return Promise.all(tree.map((node) => serializePublicTreeNode(node, withCounts)));
}