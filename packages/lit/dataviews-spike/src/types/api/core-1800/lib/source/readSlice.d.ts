import type { Collection } from "../collection/index.js";
import { type Slice } from "../query/index.js";
import { type SchemaFieldDefinition } from "../schema/index.js";
import type { SliceReading } from "./types.js";
/**
 * Read one slice by field, typed from the collection's schema. A predicate on a field
 * the schema does not define is left out: it can carry no applied value
 * of any kind, and the declaration would have refused it before this.
 *
 * A field whose kind accepts several operators reads as a record of them,
 * each present only when the slice carries it: a number or date filter as
 * its bounds, `gte` and `lte`; a `choices` filter as the sets `isAny` and
 * `isNone`; a text filter as its text under each text operator it carries,
 * `is`, `isNot`, `contains`, `notContains`, `startsWith` and `endsWith`. A
 * presence field, whose kind accepts one, reads as `true` when it asks for
 * a value and `false` when it asks for none. The search text
 * and the ordered sort terms come as they are, canonicalized.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readSlice<const TFields extends readonly SchemaFieldDefinition[], TRow extends object>(collection: Collection<TFields, TRow>, slice: Slice): SliceReading<TFields>;
