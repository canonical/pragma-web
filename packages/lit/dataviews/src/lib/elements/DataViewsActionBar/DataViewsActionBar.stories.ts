import { createArraySource, type Source } from "@canonical/dataviews-core";
import type { SelectionState } from "@canonical/dataviews-core/bindings";
import {
  type Machine,
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns, observe } from "../../../index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import {
  type MachineProvider,
  queryDeep,
  type StoryWords,
  showCode,
  useStoryProvider,
  withoutControls,
  withoutRows,
} from "../../../storybook/index.js";
import "../DataViews/index.js";
import "../DataViewsPagination/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { DataViewsActionBarProps } from "./types.js";

/** The part's properties, and the words the story's root speaks. */
type StoryArgs = DataViewsActionBarProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/ActionBar",
  tags: ["experimental"],
  component: "ds-data-views-action-bar",
  decorators: [withAppScope],
  argTypes: {
    label: { control: "text" },
    hideCount: { control: "boolean" },
    // The page's own markup, which no control can write.
    ...withoutControls("actions-slot", "indicator-slot"),
    ...withoutRows("hide-count"),
  },
  // The deselect's tooltip stands over the page, so docs preview each story
  // in its own frame.
  parameters: { docs: { story: { inline: false, iframeHeight: "360px" } } },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

const nameMachine = (machine: Machine): string => machine.name;

/**
 * A source that can archive and delete machines. Both actions take the
 * machines out of the collection, and every live request delivers again.
 */
const createManagedSource = (): Source<Machine> => {
  let remaining: readonly Machine[] = storyMachines;
  const overAnyRows = { targets: "explicit", limit: null } as const;
  const managed = createArraySource({
    rows: remaining,
    collection: machineCollection,
    actions: { archive: overAnyRows, delete: overAnyRows },
    runAction: async ({ targets }) => {
      const ids = targets.kind === "explicit" ? targets.ids : [];
      remaining = remaining.filter((row) => !ids.includes(row.id));
      managed.setRows(remaining);
      return ids.map((target) => ({
        target,
        status: "succeeded" as const,
      }));
    },
  });
  return managed;
};

/** How many machines are selected. */
const countSelected = ({ ids }: SelectionState): number => ids.size;

/**
 * One action over the selection, as the page's own button in the bar's
 * `actions` slot: pressed, it runs through the provider, which captures the
 * selection as its targets, calls the source's action and removes the
 * targets that succeed from the selection.
 */
const renderAction = (
  provider: MachineProvider,
  action: string,
  label: string,
  { destructive = false }: { readonly destructive?: boolean } = {},
): TemplateResult =>
  html`<button
    type="button"
    slot="actions"
    class=${destructive ? "ds button tertiary destructive" : "ds button tertiary"}
    @click=${() => {
      // Targets left out: the action addresses the selection. A provider
      // given no actions runs none.
      void provider.runAction?.({ action });
    }}
    >${
      destructive
        ? html`<span class="icon"
            ><svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              class="ds icon"
              aria-hidden="true"
              ><use href="/icons/delete.svg#delete"></use></svg
          ></span>`
        : nothing
    }<span class="label">${label}</span></button
  >`;

/**
 * A count that names what is selected, following the selection, in the
 * bar's `indicator` slot. It announces as the default count does.
 */
const renderMachinesSelected = (provider: MachineProvider): TemplateResult =>
  html`<span
    slot="indicator"
    role="status"
    style="padding-inline: var(--density-padding-inline); white-space: nowrap"
    >${observe(provider.store.selection.state, (selection) => {
      const count = countSelected(selection);
      return `${count} ${count === 1 ? "machine" : "machines"} selected`;
    })}</span
  >`;

/**
 * The table, the pagination bar and the action bar, in a root over a source
 * that can archive and delete the machines, five to a page, with the given
 * machines selected.
 */
const renderManaged = (
  args: StoryArgs,
  select: readonly string[] = [],
  { indicator = false }: { readonly indicator?: boolean } = {},
): TemplateResult => {
  const provider = useStoryProvider({
    source: createManagedSource,
    query: "page=1&size=5",
    prepare: (built) => {
      built.store.selection.add(select);
    },
  });
  return html`<ds-data-views .provider=${provider} .messages=${args.messages}
    ><ds-data-views-table
      label="Machines"
      selectable
      .columns=${columns}
      .getRowLabel=${nameMachine}
    ></ds-data-views-table
    ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination
    ><ds-data-views-action-bar
      label=${args.label ?? nothing}
      ?hide-count=${args.hideCount === true}
      >${indicator ? renderMachinesSelected(provider) : nothing}${renderAction(
        provider,
        "archive",
        "Archive",
      )}${renderAction(provider, "delete", "Delete", {
        destructive: true,
      })}</ds-data-views-action-bar
    ></ds-data-views
  >`;
};

const declarations = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

const nameMachine = (machine: Machine) => machine.name;

// Pressed, it runs through the provider, which captures the selection as
// its targets, runs the source's action and removes the ones that succeed.
// Targets left out: the action addresses the selection.
const run = (action: string) => () => void provider.runAction?.({ action });`;

const indicatorCode = `
    <span slot="indicator" role="status">
      \${observe(provider.store.selection.state, ({ ids }) =>
        \`\${ids.size} \${ids.size === 1 ? "machine" : "machines"} selected\`)}
    </span>`;

/** A story's consumer code: the collection, its action bar and its actions. */
const spellActionsCode = ({
  prepare,
  indicator = false,
}: {
  readonly prepare?: string | undefined;
  readonly indicator?: boolean;
} = {}) =>
  showCode({
    names: indicator ? ["createColumns", "observe"] : ["createColumns"],
    core: ["createActionRunner"],
    elements: [
      "DataViews",
      "DataViewsActionBar",
      "DataViewsPagination",
      "DataViewsTable",
    ],
    declarations,
    provider: `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    // What each operation may address; nothing else can be run.
    actions: {
      archive: { targets: "explicit", limit: null },
      delete: { targets: "explicit", limit: null },
    },
    // Resolves with one outcome per target: { target, status }.
    runAction: ({ action, targets }) => archiveMachines(action, targets),
  }),
  actions: createActionRunner,`,
    query: "page=1&size=5",
    prepare,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-table
    label="Machines"
    selectable
    .columns=\${columns}
    .getRowLabel=\${nameMachine}
  ></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
  <ds-data-views-action-bar>${indicator ? indicatorCode : ""}
    <button
      type="button"
      slot="actions"
      class="ds button tertiary"
      @click=\${run("archive")}
    >
      <span class="label">Archive</span>
    </button>
    <button
      type="button"
      slot="actions"
      class="ds button tertiary destructive"
      @click=\${run("delete")}
    >
      <span class="icon">
        <svg viewBox="0 0 16 16" class="ds icon" aria-hidden="true">
          <use href="/icons/delete.svg#delete"></use>
        </svg>
      </span>
      <span class="label">Delete</span>
    </button>
  </ds-data-views-action-bar>
</ds-data-views>`,
  });

const selectTwo = `provider.store.selection.add(["m-02", "m-06"]);`;

/**
 * Nothing selected: the table and the pagination bar, and no action bar. It
 * appears with the first selection.
 */
export const NothingSelected: Story = {
  name: "Nothing selected",
  parameters: spellActionsCode(),
  render: (args) => renderManaged(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.queryByRole("group")).toBeNull();
  },
};

/**
 * Two selected: the bar counts them, offers the actions placed in it (a
 * destructive one in the Button's destructive colour) and a deselect named
 * with what it clears. It is drawn on the design system's contrasted surface.
 */
export const TwoSelected: Story = {
  name: "Two selected",
  parameters: spellActionsCode({ prepare: selectTwo }),
  render: (args) => renderManaged(args, ["m-02", "m-06"]),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const bar = await canvas.findByRole("group", { name: "Selection actions" });
    await expect(bar).toHaveTextContent("2 machines selected");
    await expect(
      canvas.getByRole("button", { name: "Deselect 2 machines" }),
    ).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "Archive" })).toBeEnabled();
  },
};

/**
 * Selected across pages: birch is on this page and ironwood on the second.
 * The count is the whole selection, not the rows on screen.
 */
export const SelectedAcrossPages: Story = {
  name: "Selected across pages",
  parameters: spellActionsCode({
    prepare: `provider.store.selection.add(["m-02", "m-09"]);`,
  }),
  render: (args) => renderManaged(args, ["m-02", "m-09"]),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("checkbox", { name: "Select birch.example.com" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("group", { name: "Selection actions" }),
    ).toHaveTextContent("2 machines selected");
  },
};

/**
 * A caller's indicator: a count that names what is selected, in the bar's
 * `indicator` slot, where it stands in for the bar's own. It reads the
 * selection itself, and announces it as the default count does. When the
 * persistent selection panel ships, its trigger takes this place.
 */
export const CustomIndicator: Story = {
  name: "Custom indicator",
  parameters: spellActionsCode({ prepare: selectTwo, indicator: true }),
  render: (args) => renderManaged(args, ["m-02", "m-06"], { indicator: true }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await canvas.findByRole("group", { name: "Selection actions" });
    const bar = canvasElement.querySelector("ds-data-views-action-bar");
    if (bar === null) throw new Error("no action bar");
    // The page's indicator stands in the bar's slot, and the bar's own count
    // gives way to it.
    await expect(within(bar).getByRole("status")).toHaveTextContent(
      "2 machines selected",
    );
    await expect(bar.shadowRoot?.querySelector('[role="status"]')).toBeNull();
  },
};

/**
 * Archived: two machines were selected and Archive was pressed. The source
 * archived both, they left the collection and the selection, and with nothing
 * left selected the bar went with them. Ten machines remain.
 */
export const Archived: Story = {
  parameters: spellActionsCode({ prepare: selectTwo }),
  render: (args) => renderManaged(args, ["m-02", "m-06"]),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const archive = await canvas.findByRole("button", { name: "Archive" });
    await userEvent.click(archive);
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 10 machines",
      ),
    );
  },
};
