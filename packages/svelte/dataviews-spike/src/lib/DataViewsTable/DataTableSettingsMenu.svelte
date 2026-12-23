<script lang="ts">
  import Menu from "../common/Menu.svelte";
  import { getRoot } from "../DataViews/context.js";
  import { getTable } from "./context.js";

  const root = getRoot();
  const { columns } = getTable();
  const { settings, resettable, waiting, linked } = $derived(columns.state);

  const entries = $derived([
    ...settings.map(({ column, items }) =>
      items.map(({ id, disabled, change, write }) => ({
        id: `${column.id}:${id}`,
        label: write(column.header),
        disabled,
        href: columns.machine.spellHref({ column: column.id, change }),
        onchoose: () => columns.machine.change(column.id, change),
      })),
    ),
    [
      {
        id: "reset",
        label: root.messages.resetTableSettings,
        disabled: waiting !== null || !resettable,
        href: columns.machine.spellHref("reset"),
        onchoose: () => columns.machine.reset(),
      },
    ],
  ]);
</script>

<!-- Before scripts run it works by its links alone. -->
<Menu
  class="data-table-settings-menu"
  icon="settings"
  label={root.messages.tableSettings}
  disabled={!root.hydrated && !linked}
  {waiting}
  {entries}
/>
