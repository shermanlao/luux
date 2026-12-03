export function looksLikeSupplierSeoDump(prose: string): boolean {
  const head = prose.slice(0, 120);
  if (/^specifications\b/i.test(head.trim())) return true;
  if (/\bbrand\s*name\s*:/i.test(head)) return true;
  if (/\bcertification\s*:/i.test(head) && /\bbase\s*type\s*:/i.test(head)) return true;
  if (/\btaonuanshu\b/i.test(prose)) return true;
  return false;
}

/** Curated listing descriptions from product facts (boot migrations do not invent these). */
export const PRODUCT_LISTING_DESCRIPTION_BY_ID: Readonly<Record<number, string>> = {
  45: 'Iron birdcage-frame pendant lamp with polished chrome finish and E27 base.',
};

export function curatedProductListingDescription(product: { id: number }): string | null {
  const curated = PRODUCT_LISTING_DESCRIPTION_BY_ID[product.id];
  if (curated) return curated;
  return null;
}