import { chooseArrangement } from "../clauses/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import type { SourceCapabilities } from "../source/index.js";
import { listOfferedOperators } from "../source/index.js";
import type { ListedFilter, QuickFiltersConfig } from "./types.js";

/**
 * The fields asked for as quick filters, each with the arrangement it takes.
 * Throws for a field the schema lacks, one listed twice, and one asked to
 * show as words it cannot. Pure.
 *
 * @param fields - The fields, in order.
 * @param schema - The collection's schema.
 * @param capabilities - What the source can filter.
 * @returns The filters, in the same order.
 */
export default function listFilters(
  fields: QuickFiltersConfig["fields"],
  schema: Schema<readonly SchemaFieldDefinition[]>,
  capabilities: SourceCapabilities,
): readonly ListedFilter[] {
  const seen = new Set<string>();
  return fields.map((entry) => {
    const asked =
      typeof entry === "string"
        ? { field: entry, arrangement: undefined }
        : entry;
    const { field } = asked;
    const definition = schema.findField(field);
    if (definition === undefined) {
      throw new Error(
        `DataViewsQueryBar: the schema has no field "${field}" to show as a quick filter`,
      );
    }
    if (seen.has(field)) {
      throw new Error(
        `DataViewsQueryBar: the quick filter "${field}" is listed twice`,
      );
    }
    seen.add(field);
    return {
      definition,
      arrangement: chooseArrangement(
        definition,
        asked.arrangement,
        listOfferedOperators(definition, capabilities),
      ),
    };
  });
}
