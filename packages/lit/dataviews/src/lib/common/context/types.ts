import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  Announcer,
  ColumnBase,
  ColumnControls,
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

/** A column as the settings menu names it: by its heading. */
type SettingsColumn = ColumnBase & {
  readonly header: string | TemplateResult;
};

/** The machine of a table's columns, as far as the settings menu reads it. */
type SettingsControls = Pick<
  ColumnControls<SettingsColumn, string | TemplateResult>,
  "state" | "change" | "reset" | "spellHref"
>;

/**
 * What a table with settings shares with the menu it draws: the root the
 * table draws from, and the machine of its columns, which the table observes.
 * Another object only when either changes.
 */
export type SettingsValue = {
  readonly scope: RootValue;
  readonly controls: SettingsControls;
  /**
   * The same columns as a server reads them: a machine nothing observes,
   * whose links still lead somewhere. The menu takes over a server's page
   * from it, whether the table has taken over its own already or not.
   */
  readonly readServed: () => Pick<SettingsControls, "state" | "spellHref">;
};
