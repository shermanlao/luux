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
    id: 2,
    oldHandle:
      'nordic-postmodern-glass-led-pendant-light-luxury-suspension-lamp-for-living-room-kitchen-dining-room-loft-home-decor',
    newHandle: 'oboe-pendant-lamp',
  },
  {
    id: 4,
    oldHandle:
      'modern-solid-wood-resin-pendant-light-chinese-japanese-nordic-creative-retro-branch-lamp-for-dining-kitchen-island-wooden-lamp',
    newHandle: 'laputa-pendant-lamp',
  },
  {
    id: 5,
    oldHandle:
      'creative-design-red-line-lamp-restaurant-chandelier-art-kitchen-lamp-tubular-suspension-lamp-led-long-glass-linear-lamp',
    newHandle: 'conduit-pendant-lamp',
  },
  {
    id: 7,
    oldHandle: 'led-pendant-lights-chandelier-mirror-lamp-home-kitchen-island-dining-living-room',
    newHandle: 'bowling-pin-pendant-lamp',
  },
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
  {
    id: 74,
    oldHandle:
      'retro-colorful-berry-glass-wall-lamp-french-shell-shape-background-wall-living-room-bedroom-bedside-interior-decoration-lamp',
    newHandle: 'scarf-wall-lamp',
  },
  {
    id: 78,
    oldHandle:
      'modern-color-balloon-ceiling-lights-childrens-bedroom-room-art-lamp-led-lights-for-room-room-decor-suspension-luminaire',
    newHandle: 'balloon-ceiling-lamp',
  },
  {
    id: 80,
    oldHandle:
      'led-feather-light-modern-minimalist-creative-leaf-shaped-design-lighting-for-living-room-sofa-corridor-bedroom-art-wall-lamp',
    newHandle: 'feather-wall-lamp',
  },
  { id: 18, oldHandle: 'pipe-table-lamp-copy-copy', newHandle: 'pipe-wall-lamp' },
  { id: 19, oldHandle: 'pipe-table-lamp-copy', newHandle: 'pipe-floor-lamp' },
  { id: 57, oldHandle: 'floating-smoke-pendant-lamp-copy', newHandle: 'smoke-ceiling-lamp' },
];

export { stripTrailingSpecListStyle } from './spec-list-style';

export const TABLE_LAMP_COLLECTION_ID = 4;
export const EGG_PRODUCT_ID = 55;

export const UNFEATURE_PRODUCT_IDS = [84, 85] as const;
export const FEATURE_PRODUCT_IDS = [57, 80] as const;
export const BOWLING_PIN_LONG_HANDLE =
  'led-pendant-lights-chandelier-mirror-lamp-home-kitchen-island-dining-living-room';
export const SCARF_LONG_HANDLE =
  'retro-colorful-berry-glass-wall-lamp-french-shell-shape-background-wall-living-room-bedroom-bedside-interior-decoration-lamp';