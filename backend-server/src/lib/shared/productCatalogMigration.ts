const CAGE_BRAND_PATTERN = /\b(?:Foscarini|Spokes)\b/gi;
const EGG_BRAND_PATTERN = /\b(?:Akari|Noguchi)\b/gi;

export function normalizePlainText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function stripCageDesignerNames(text: string): string {
  return normalizePlainText(text.replace(CAGE_BRAND_PATTERN, ''));
}

/** Strip Akari/Noguchi only when present; no whitespace or hyphen normalization (safe for HTML). */
export function stripEggDesignerNames(text: string): string {
  if (!text || !/\b(?:Akari|Noguchi)\b/i.test(text)) return text;
  return text.replace(EGG_BRAND_PATTERN, '');
}

/** Leave Egg body_html byte-for-byte unless Akari or Noguchi appear in the HTML. */
export function migrateEggBodyHtml(html: string): string {
  return stripEggDesignerNames(html);
}

/** Remove brand tokens from Cage spec rows; drop rows that become empty. Idempotent. */
export function migrateCageBodyHtml(html: string): string {
  if (!html || !/\b(?:Foscarini|Spokes)\b/i.test(html)) return html;

  let next = html;
  const rowPattern =
    /<p>\s*<span>([^<]*)<\/span>\s*:\s*<span[^>]*>([^<]*)<\/span>\s*<\/p>/gi;
  next = next.replace(rowPattern, (full, rawLabel: string, rawValue: string) => {
    const label = stripCageDesignerNames(rawLabel);
    const value = stripCageDesignerNames(rawValue);
    if (!label && !value) return '';
    if (!value && /^decor led hanging lamp$/i.test(label)) return '';
    const safeLabel = label || rawLabel;
    const safeValue = value || rawValue;
    if (safeLabel === rawLabel && safeValue === rawValue) return full;
    return `<p><span>${safeLabel}</span>: <span style="color: #333;">${safeValue}</span></p>`;
  });

  next = next.replace(CAGE_BRAND_PATTERN, '');
  return next;
}

export function textContainsTbd(html: string): boolean {
  return /\bTBD\b/i.test(html || '');
}

export const PRODUCT_HANDLE_RENAMES_BY_ID: ReadonlyArray<{ id: number; newHandle: string; oldHandle: string }> = [
  {
    id: 45,
    oldHandle:
      'foscarini-spokes-iron-birdcage-restaurant-pendant-light-designer-edition-luxury-bar-creative-living-room-pendant-light',
    newHandle: 'cage-pendant-lamp',
  },
  {
    id: 55,
    oldHandle:
      'japanese-design-akari-noguchi-yong-table-lamp-rice-paper-standing-lamp-bedroom-home-decor-study-living-room-bar-light-fixtures',
    newHandle: 'egg-table-lamp',
  },
  { id: 18, oldHandle: 'pipe-table-lamp-copy-copy', newHandle: 'pipe-wall-lamp' },
  { id: 19, oldHandle: 'pipe-table-lamp-copy', newHandle: 'pipe-floor-lamp' },
  { id: 57, oldHandle: 'floating-smoke-pendant-lamp-copy', newHandle: 'smoke-ceiling-lamp' },
];

export const TABLE_LAMP_COLLECTION_ID = 4;
export const EGG_PRODUCT_ID = 55;

export const UNFEATURE_PRODUCT_IDS = [84, 85] as const;
export const FEATURE_PRODUCT_IDS = [57, 80] as const;
export const FEATHER_WALL_HANDLE =
  'led-feather-light-modern-minimalist-creative-leaf-shaped-design-lighting-for-living-room-sofa-corridor-bedroom-art-wall-lamp';