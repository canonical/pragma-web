import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  Announcer,
  FilterInputs,
  ResolvedLabels,
} from "@canonical/dataviews-core/bindings";
import type { TemplateResult } from "lit";

/**
 * What one root shares with the parts in its reach: what every machine of the
 * core is built from, the root's filter records, and its whole announcer,
 * whose live region the root draws. Another object only when the provider or
 * the words change.
 */
export type RootValue = {
  readonly provider: AnyDataViewsProvider;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  /** It takes text, and the template a sentence around a drawn heading is. */
  readonly announcer: Announcer<TemplateResult>;
  readonly inputs: FilterInputs<readonly SchemaFieldDefinition[]>;
};

/** The words a root is given beside its provider. */
export type RootWords = {
  readonly messages?: Partial<DataViewsMessages> | undefined;
  readonly labels?: DataViewsLabels | undefined;
};
