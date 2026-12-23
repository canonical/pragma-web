<script lang="ts">
  import Menu, { type MenuEntry } from "../common/Menu.svelte";
  import { getRoot } from "../DataViews/context.js";
  import { getTable } from "./context.js";
  import type { ColumnChange, ColumnSetting } from "./types.js";

  const root = getRoot();
  const { columns } = getTable();
  const { settings, resettable, waiting } = $derived(columns.state);

  const buildChange = (
    { column, changes }: ColumnSetting,
    change: ColumnChange,
    write: (name: string) => string,
  ): MenuEntry => {
    // It says why it stays, and choosing it says so again.
    const isKept =
      change === "hide" && (column.rowHeader || column.hideable === false);
    return {
      key: change,
      label: (isKept ? root.messages.columnAlwaysShown : write)(column.header),
      disabled: waiting !== null || (!changes[change] && !isKept),
      href: root.hydrated
        ? null
        : columns.machine.spellHref({ column: column.id, change }),
      onchoose: () => columns.machine.change(column.id, change),
    };
  };
  const listChanges = (setting: ColumnSetting): readonly MenuEntry[] => {
    const { messages } = root;
    return [
      setting.hidden
        ? buildChange(setting, "show", messages.showNamedColumn)
        : buildChange(setting, "hide", messages.hideNamedColumn),
      buildChange(setting, "move-left", messages.moveNamedColumnLeft),
      buildChange(setting, "move-right", messages.moveNamedColumnRight),
    ].map((entry) => ({ ...entry, key: `${setting.column.id}:${entry.key}` }));
  };
  const entries = $derived([
    waiting === null
      ? []
      : [{ key: "waiting", label: waiting, disabled: true }],
    ...settings.map(listChanges),
    [
      {
        key: "reset",
        label: root.messages.resetTableSettings,
        disabled: waiting !== null || !resettable,
        href: root.hydrated ? null : columns.machine.spellHref("reset"),
        onchoose: () => columns.machine.reset(),
      },
    ],
  ] satisfies readonly (readonly MenuEntry[])[]);
  // Before scripts run it works by its links alone.
  const leadsNowhere = $derived(
    !root.hydrated && entries.flat().every(({ href }) => !href),
  );
</script>

<Menu
  class="data-table-settings-menu"
  icon="settings"
  label={root.messages.tableSettings}
  disabled={leadsNowhere}
  {entries}
/>
