import type { DisplayStatus } from "@canonical/dataviews-core";
import type {
  ColumnControls,
  RowScopes,
  SortControls,
} from "@canonical/dataviews-core/bindings";
import type { TemplateResult } from "lit";
import type { DataTableColumn } from "../../../columns/index.js";
import type { RootValue } from "../../../common/context/types.js";
import type MenuController from "../../../common/menu/MenuController.js";
import type { Renderable } from "../../../types.js";
import type ColumnResizeController from "./ColumnResizeController.js";

/**
 * A column as the table draws it: with its heading, the field's label where
 * the column gave none. An element knows no record type, so its cell takes a
 * record of any.
 */
export type HeadedColumn = DataTableColumn<never> & {
  readonly header: string | TemplateResult;
};

/** What every part of the table is drawn from, for one drawing. */
export type TableView = {
  /** The root the table draws from: its own, or the one around it. */
  readonly scope: RootValue;
  /** Whether scripts run the table: false for a server's drawing. */
  readonly scripted: boolean;
  readonly controls: ColumnControls<HeadedColumn, string | TemplateResult>;
  readonly sort: SortControls;
  readonly scopes: RowScopes<object>;
  readonly menus: MenuController;
  readonly resizes: ColumnResizeController;
  /** Each shown column's width at rest; empty until the table is measured. */
  readonly widths: readonly number[];
  readonly selectable: boolean;
  readonly getRowLabel: ((record: never, rowId: string) => string) | undefined;
  readonly renderStatus: ((status: DisplayStatus) => Renderable) | undefined;
  /** How many tracks a row spans: its columns and the cells beside them. */
  readonly span: number;
};
