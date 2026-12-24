import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns } from "../../../index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import {
  type MachineProvider,
  queryDeep,
  readFocus,
  type StoryWords,
  showCode,
  useStoryProvider,
} from "../../../storybook/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { DataTableSettingsMenuProps } from "./types.js";

/** The part's properties, and the words the story's root speaks. */
type StoryArgs = DataTableSettingsMenuProps & StoryWords;

const meta = {
  title: "subcomponents/DataTableSettingsMenu",
  component: "ds-data-table-settings-menu",
  tags: ["experimental"],
  decorators: [withAppScope],
  argTypes: { messages: { control: false } },
  // The menu is a top-layer popover, so docs preview each story in its own
  // frame, tall enough for the open menu.
  parameters: { docs: { story: { inline: false, iframeHeight: "440px" } } },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", hideable: false, sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", hideable: false, sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;

const renderCode = `<ds-data-views .provider=\${provider}>
  <ds-data-views-table
    id="machines"
    label="Machines"
    settings
    .columns=\${columns}
  ></ds-data-views-table>
</ds-data-views>`;

const ELEMENTS = ["DataViews", "DataViewsTable", "DataTableSettingsMenu"];

/** Close the open settings menu from its button, leaving the story at rest. */
const closeMenu = async (
  canvas: ReturnType<typeof queryDeep>,
): Promise<void> => {
  const trigger = canvas.getByRole("button", { name: "Table settings" });
  await userEvent.click(trigger);
  await waitFor(() =>
    expect(trigger).toHaveAttribute("aria-expanded", "false"),
  );
};

/**
 * Hide the owner and put the status first before the story is drawn.
 *
 * @note Impure: changes the provider's preferences.
 */
const arrangeForTheViewer = (provider: MachineProvider): void => {
  provider.store.preferences.arrange({
    "table.machines.order": ["status", "name", "cores", "owner"],
    "table.machines.hidden": ["owner"],
  });
};

/** The table with its settings, over one root speaking `messages` when given. */
const renderCollection = (
  { messages }: StoryArgs,
  prepare?: (provider: MachineProvider) => void,
): TemplateResult =>
  html`<ds-data-views
    .provider=${useStoryProvider({ prepare })}
    .messages=${messages}
    ><ds-data-views-table
      id="machines"
      label="Machines"
      settings
      .columns=${columns}
    ></ds-data-views-table
  ></ds-data-views>`;

/**
 * Default: the settings button ends the table's header. Its menu lists every
 * column with a toggle named for it, Move left and Move right, then Reset
 * table settings. Host is declared `hideable: false`, so its menu says it is
 * always shown; the last column shown can never be hidden.
 */
export const Default: Story = {
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    render: renderCode,
  }),
  render: (args) => renderCollection(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Table settings" }),
    );
    await expect(
      await canvas.findByRole("menuitem", { name: "Host is always shown" }),
    ).toBeInTheDocument();
    await closeMenu(canvas);
  },
};

/**
 * Without a location: no change leads anywhere before scripts run, so the
 * button is drawn disabled and hidden until scripting can drive it. Here
 * scripts run, so it shows, enabled, and opens the menu.
 */
export const WithoutALocation: Story = {
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    render: renderCode,
  }),
  render: (args) => renderCollection(args),
  play: async ({ canvasElement }) => {
    const trigger = await queryDeep(canvasElement).findByRole("button", {
      name: "Table settings",
    });
    await expect(trigger).toBeVisible();
    await expect(trigger).toBeEnabled();
  },
};

/**
 * Hide a column: choosing Hide Owner takes the column out of this table,
 * says so, and returns focus to the settings button.
 */
export const HideAColumn: Story = {
  name: "Hide a column",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    render: renderCode,
  }),
  render: (args) => renderCollection(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Table settings" }),
    );
    await userEvent.click(
      await canvas.findByRole("menuitem", { name: "Hide Owner" }),
    );
    await waitFor(() =>
      expect(canvas.queryByRole("columnheader", { name: "Owner" })).toBeNull(),
    );
    await waitFor(() =>
      expect(readFocus()).toBe(
        canvas.getByRole("button", { name: "Table settings" }),
      ),
    );
  },
};

/**
 * Arranged by the viewer: the status moved first and the owner hidden. The
 * menu lists the columns in that order, the owner with Show in place of
 * Hide; Reset table settings returns the declared arrangement.
 */
export const ArrangedByTheViewer: Story = {
  name: "Arranged by the viewer",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    prepare: `provider.store.preferences.arrange({
  "table.machines.order": ["status", "name", "cores", "owner"],
  "table.machines.hidden": ["owner"],
});`,
    render: renderCode,
  }),
  render: (args) => renderCollection(args, arrangeForTheViewer),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Table settings" }),
    );
    const menu = await canvas.findByRole("menu", { name: "Table settings" });
    await expect(
      within(menu).getAllByRole("menuitem").at(0),
    ).toHaveAccessibleName("Hide Status");
    await expect(
      within(menu).getByRole("menuitem", { name: "Show Owner" }),
    ).toBeInTheDocument();
    await closeMenu(canvas);
  },
};
