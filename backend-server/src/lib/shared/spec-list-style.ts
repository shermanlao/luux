/** Shared product spec list styling (formerly inlined in product body_html). */
export const SPEC_LIST_CSS = `.spec-list {
  max-width: 600px;
}
.spec-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}
.spec-label {
  width: 140px;
  flex-shrink: 0;
  color: #000;
}
.spec-value {
  color: #333333;
  text-align: left;
  flex-grow: 1;
}`;

/**
 * Trailing spec-list style block, optionally followed by only whitespace and a closing </div>
 * (historical productImport wrap). Group 1 is the suffix to keep (whitespace / closing div).
 */
const TRAILING_SPEC_STYLE_BLOCK = /<style>[\s\S]*?\.spec-list[\s\S]*?<\/style>(\s*(?:<\/div>\s*)?)$/i;

/** Leave body_html byte-for-byte when no trailing .spec-list style block is present. */
export function stripTrailingSpecListStyle(html: string): string {
  if (!html || !TRAILING_SPEC_STYLE_BLOCK.test(html)) return html;
  return html.replace(TRAILING_SPEC_STYLE_BLOCK, (_full, suffix: string) => suffix);
}