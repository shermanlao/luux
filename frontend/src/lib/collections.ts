import { pickProductCollectionTrail } from '@shared/collectionHierarchy';
import type { Collection, Product } from './types';

function withPrefix(localePrefix: string, path: string) {
  if (!localePrefix) return path;
  if (path === '/') return localePrefix;
  return `${localePrefix}${path}`;
}

export function collectionBreadcrumbItems(
  collection: Collection,
  labels: { home: string; collections: string },
  localePrefix = ''
) {
  const items = [
    { name: labels.home, path: withPrefix(localePrefix, '/') },
    { name: labels.collections, path: withPrefix(localePrefix, '/collections') },
  ];
  if (collection.parent) {
    items.push({
      name: collection.parent.title,
      path: withPrefix(localePrefix, `/collections/${collection.parent.handle}`),
    });
  }
  items.push({
    name: collection.title,
    path: withPrefix(localePrefix, `/collections/${collection.handle}`),
  });
  return items;
}

export function productCollectionBreadcrumbItems(product: Product, localePrefix = '') {
  const trail = pickProductCollectionTrail(product.collections);
  const items = [{ name: 'Home', path: withPrefix(localePrefix, '/') }];
  for (const row of trail) {
    items.push({ name: row.title, path: withPrefix(localePrefix, `/collections/${row.handle}`) });
  }
  items.push({ name: product.title, path: withPrefix(localePrefix, `/products/${product.handle}`) });
  return items;
}