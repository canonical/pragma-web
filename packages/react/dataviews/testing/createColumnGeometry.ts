import {
  type ColumnBase,
  type ColumnControls,
  createColumnControls,
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import {
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";

/** The widths of a table "t" over a fresh provider, and where they are kept. */
export default function createColumnGeometry(columns: readonly ColumnBase[]) {
  const { provider } = createMachineProvider();
  const controls: ColumnControls = createColumnControls(
    {
      provider,
      messages: resolveMessages({}),
      names: resolveLabels(machines, {}),
      announcer: { announce: () => {} },
    },
    { table: "t", columns, sayHeading: ({ id }, write) => write(id) },
  );
  return {
    ...controls.state.get().geometry,
    preferences: provider.store.preferences,
  };
}
