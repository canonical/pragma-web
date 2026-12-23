import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";

/**
 * Props of the hidden query fields of a GET search form. Exempt from the
 * native-prop extension convention: it renders no root element.
 */
export type HiddenQueryFieldsProps = {
  /** The provider whose applied query the destination is spelled from. */
  readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
};
