import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { ArraySource, ArraySourceConfig } from "./types.js";
/**
 * Create a source over a complete local record set. Each request is
 * filtered, searched and ordered over every record and then windowed, so
 * both counts are exact rather than one loaded page's, and so is every
 * facet, which it declares for each field that is not text. Grouping is not
 * executed here, so a grouped query is refused rather than answered with
 * ungrouped rows.
 *
 * @note Impure: holds its rows and the requests delivered from them, and
 * keeps the last slice it executed, so paging it does not run it again.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createArraySource<const TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: ArraySourceConfig<TFields, TRow>): ArraySource<TRow>;
