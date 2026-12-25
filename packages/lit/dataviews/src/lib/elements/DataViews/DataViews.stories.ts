import type { ResultGroupState } from "@canonical/dataviews-core";
import {
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, LitElement } from "lit";
import { expect, waitFor, within } from "storybook/test";
import type { DataViewsProps } from "../../../index.js";
import {
  createColumns,
  DataViewsController,
  DataViewsValueController,
} from "../../../index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  queryDeep,
  type StoryWords,
  showCode,
  withoutControls,
} from "../../../storybook/index.js";
import "../DataViewsPagination/index.js";
import "../DataViewsTable/index.js";
import "./index.js";

const meta = {
  title: "patterns/DataViews",
  tags: ["experimental"],
  component: "ds-data-views",
  decorators: [withAppScope],
  argTypes: {
    provider: {
      control: false,
      type: { name: "other", value: "DataViewsProvider", required: true },
    },
    ...withoutControls("labels", "default-slot"),
    messages: { control: false },
  },
} satisfies Meta<DataViewsProps>;

export default meta;
type Story = StoryObj<StoryWords>;

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name" }, { field: "status" }, { field: "cores" }],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name" },
    { field: "status" },
    { field: "cores" },
  ],
});`;

/**
 * The root on its own: one provider put in reach of the parts inside it, here
 * a table and its pagination. Neither takes a provider; both read the root.
 */
export const Default: Story = {
  parameters: showCode({
    elements: ["DataViews", "DataViewsPagination", "DataViewsTable"],
    declarations: columnsCode,
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
  <ds-data-views-pagination label="Machines pagination"></ds-data-views-pagination>
</ds-data-views>`,
  }),
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  render: () =>
    html`<ds-data-views-table
        .columns=${columns}
        label="Machines"
      ></ds-data-views-table>
      <ds-data-views-pagination
        label="Machines pagination"
      ></ds-data-views-pagination>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const table = await canvas.findByRole("table", { name: "Machines" });
    // The header row and the five rows of the first page.
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(6),
    );
    await expect(
      canvas.getByRole("navigation", { name: "Machines pagination" }),
    ).toBeInTheDocument();
  },
};

/** How many rows a result puts on the page. */
const countShown = (result: ResultGroupState<Machine>): number =>
  result.rows.entries.length;

/** A child of the application's own, reading the rows the root holds. */
class MachineCount extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly shown = new DataViewsValueController(
    this,
    () => this.dataViews.scope?.store.result.state,
    { select: countShown },
  );

  /** In the page's own tree, so the page's styles reach its paragraph. */
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  protected override shouldUpdate(): boolean {
    return this.dataViews.scope !== undefined;
  }

  protected override render() {
    return html`<p>${this.shown.value} machines on this page</p>`;
  }
}

if (customElements.get("story-machine-count") === undefined) {
  customElements.define("story-machine-count", MachineCount);
}

/**
 * The application's own child: any element inside the root reads it through
 * a `DataViewsController`, here to count the rows on the page beside the
 * table that shows them.
 */
export const OwnChild: Story = {
  name: "Own child",
  parameters: showCode({
    names: ["createColumns", "DataViewsController", "DataViewsValueController"],
    core: ["type ResultGroupState"],
    lit: ["LitElement"],
    elements: ["DataViews", "DataViewsTable"],
    declarations: `${columnsCode}

const countShown = (result: ResultGroupState<Machine>): number =>
  result.rows.entries.length;

// Any element inside the root reads it.
class MachineCount extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly shown = new DataViewsValueController(
    this,
    () => this.dataViews.scope?.store.result.state,
    { select: countShown },
  );

  // In the page's own tree, so the page's styles reach its paragraph.
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  protected override shouldUpdate(): boolean {
    return this.dataViews.scope !== undefined;
  }

  protected override render() {
    return html\`<p>\${this.shown.value} machines on this page</p>\`;
  }
}

customElements.define("app-machine-count", MachineCount);`,
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <app-machine-count></app-machine-count>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
</ds-data-views>`,
  }),
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  render: () =>
    html`<story-machine-count></story-machine-count>
      <ds-data-views-table
        .columns=${columns}
        label="Machines"
      ></ds-data-views-table>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(
        within(table)
          .getAllByRole("row")
          .filter((row) => within(row).queryAllByRole("cell").length > 0),
      ).toHaveLength(5),
    );
    await expect(
      canvas.getByText("5 machines on this page"),
    ).toBeInTheDocument();
  },
};
