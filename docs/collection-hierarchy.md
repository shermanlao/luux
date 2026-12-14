# Collection hierarchy

Shop collections support **two levels**: a top-level parent (for example **LIGHTING**, handle `lighting`) and child subcategories (for example **CEILING**, handle `ceiling`). Child handles and product links stay on the flat URLs shoppers already use (`/collections/ceiling`, not `/collections/lighting/ceiling`).

## Database

- Column `collections.parent_id` (nullable FK to `collections.id`, `ON DELETE SET NULL`).
- Added on API boot by `ensureCollectionParentColumn()` in `backend-server/src/seed/defaults.ts` (same pattern as other additive column migrations), after `sequelize.sync()`.

## Boot seed

`ensureCollectionHierarchySeed()` runs on every API start (idempotent):

| Handle | Title | Parent | Published |
| --- | --- | --- | --- |
| `lighting` | LIGHTING | — | yes |
| `ceiling`, `floor`, `pendant`, `table-lamp`, `wall` | unchanged titles | LIGHTING | unchanged |
| `furniture` | FURNITURE | — | no |
| `table` | TABLE | FURNITURE | no |
| `chair` | CHAIR | FURNITURE | no |

The lighting subcategory **TABLE** uses handle `table-lamp`; the furniture subcategory **TABLE** uses handle `table`. They are separate rows; the admin product editor labels them `LIGHTING / TABLE` and `FURNITURE / TABLE`.

Existing product ↔ collection links are **not** copied onto the Lighting parent. Parent collection pages aggregate products linked to the parent **or** any published-visible child, deduplicated by product id.

## Public visibility

A collection is shown in the nav, `/collections` index, and public API only when it is published **and** (if it has a parent) the parent is published. Unpublished Furniture and its children stay admin-only.

## API

- `GET /api/site` and `GET /api/collections` return a **tree**: top-level entries with a `children` array.
- `GET /api/collections/:handle` uses aggregated products for parent handles.
- Admin: `POST /api/admin/collections` and `PUT /api/admin/collections/:id` accept `parent_id`; the API enforces the two-level rules.

## Tests

`backend-server/src/lib/shared/collectionHierarchy.test.ts` covers parent validation, visibility, tree building, product breadcrumb trail selection, and admin product list collection filtering.

Admin `/admin/products` uses `groupAdminCollections` / `formatAdminCollectionLabel` in the collection filter and lists assignments in the Collections column. `productMatchesAdminCollectionFilter` applies when a top-level parent is selected in the filter.