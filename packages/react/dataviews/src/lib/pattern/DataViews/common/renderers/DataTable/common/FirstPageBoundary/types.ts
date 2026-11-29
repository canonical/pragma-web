import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactElement } from "react";

/**
 * Props of the boundary a streamed first page arrives through.
 *
 * Exempt from the native-prop extension convention: it renders no element
 * of its own.
 */
export type FirstPageBoundaryProps = {
  /** The provider whose first page the table waits for. */
  readonly provider: Pick<
    DataViewsProvider<readonly SchemaFieldDefinition[], object>,
    "state" | "observe"
  >;
  /** The table: drawn over the pending page as the shell, then with rows. */
  readonly children: ReactElement;
};
