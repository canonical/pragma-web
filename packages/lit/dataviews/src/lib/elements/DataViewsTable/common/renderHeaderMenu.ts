import type { ColumnHeading } from "@canonical/dataviews-core/bindings";
import { html, type TemplateResult } from "lit";
import renderDropdownMenu from "../../../common/menu/renderDropdownMenu.js";
import type { MenuEntry } from "../../../common/menu/types.js";
import composeMessage from "../../../common/templates/composeMessage.js";
import type { HeadedColumn, TableView } from "./types.js";

const componentCssClassName = "ds data-table-header-menu";

type Menu = NonNullable<ColumnHeading<HeadedColumn>["menu"]>;

/**
 * The menu's entries: why nothing can change yet, above; the ordering's
 * items; then the column's own.
 */
const listEntries = (
  { sort, column }: Menu,
  waiting: string | null,
): readonly MenuEntry[] => [
  ...(waiting === null
    ? []
    : ([
        { kind: "item", key: "reason", label: waiting, disabled: true },
        { kind: "separator", key: "separator:reason" },
      ] as const)),
  ...sort.map(
    ({ id, label, disabled }) =>
      ({ kind: "item", key: id, label, words: label, disabled }) as const,
  ),
  ...(sort.length === 0
    ? []
    : ([{ kind: "separator", key: "separator" }] as const)),
  ...column.map(
    ({ id, label, disabled }) =>
      ({ kind: "item", key: id, label, words: label, disabled }) as const,
  ),
];

/**
 * A column's menu, in its heading: sort by the column, hide it, or move it.
 * Offered once scripts run, wherever the menu has something to do.
 *
 * @param view - What the table is drawn from.
 * @param heading - The column's heading, whose menu is not null.
 * @param menu - That menu.
 * @param labelId - The id of what names the heading.
 * @returns The menu's button and its popover.
 */
export default function renderHeaderMenu(
  view: TableView,
  { column }: ColumnHeading<HeadedColumn>,
  menu: Menu,
  labelId: string,
): TemplateResult {
  const { messages } = view.scope;
  const { waiting } = view.controls.state.get();
  const nameId = `${labelId}-menu`;
  const { header } = column;
  return html`<span id=${nameId} hidden
      >${composeMessage((place) => messages.columnOptions(place(header)))}</span
    >${renderDropdownMenu(view.menus, {
      id: `menu-${column.id}`,
      icon: "menu-contextual",
      className: componentCssClassName,
      // The heading need not be text, so it names the button by reference.
      triggerLabelledBy: nameId,
      ...(typeof header === "string"
        ? { label: messages.columnOptions(header) }
        : { labelledBy: nameId }),
      entries: listEntries(menu, waiting),
      onSelect: (key) => {
        const sort = menu.sort.find(({ id }) => id === key);
        if (sort !== undefined) {
          view.sort.change(sort.change);
        }
        const change = menu.column.find(({ id }) => id === key);
        if (change !== undefined) {
          view.controls.change(column.id, change.change);
        }
      },
    })}`;
}
