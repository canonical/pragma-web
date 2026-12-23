import type {
  DataViewsProvider,
  QueryState,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { QueryDestination } from "@canonical/dataviews-core/bindings";

/**
 * Props of the hidden query fields of one GET form. Exempt from the
 * native-prop extension convention: it renders no root element.
 */
export type HiddenQueryFieldsProps = {
  /** The provider whose applied query the destination is spelled from. */
  readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
  /**
   * The destination the form's submission reaches, from the query state.
   * Compared by identity, so a caller keeps one at module scope.
   */
  readonly readDestination: (state: QueryState) => QueryDestination;
  /** The names the form's own visible controls submit, left out here. */
  readonly omit: readonly string[];
};
