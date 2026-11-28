import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactElement } from "react";

/**
 * Props of the gate that holds a table until its first page.
 *
 * Exempt from the native-prop extension convention: it renders no element
 * of its own.
 */
export type FirstPageGateProps = {
  /** The provider whose first page the table waits for. */
  readonly provider: Pick<
    DataViewsProvider<readonly SchemaFieldDefinition[], object>,
    "state"
  >;
  /** Called once the table is first drawn. */
  readonly onOpen: () => void;
  /** The table, drawn once the first page is in. */
  readonly children: ReactElement;
};
