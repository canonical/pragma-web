import type { RowScopes, RowScopesConfig } from "./types.js";
/**
 * Create the row-scope registry of one mounted table.
 *
 * One scope is minted per row identity and reused for that row's whole life
 * in the model: every cell of a row shares its channels, so nothing is minted
 * per cell or per render. A replaced record republishes the whole row and
 * only the fields whose values changed; a selection change publishes only to
 * the rows whose membership changed. Scopes for rows that leave the model are
 * released, so retention is bounded by the rows actually modelled.
 *
 * Observation is a separate step: the registry is readable as soon as it is
 * built, and only `observe()` subscribes.
 *
 * @note Impure: holds a scope and its channels per row, and publishes
 * row and selection changes into them.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createRowScopes<TRow extends object>(config: RowScopesConfig<TRow>): RowScopes<TRow>;
