import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  storyWorkloads,
  type Workload,
  workloadCollection,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect } from "storybook/test";
import { createColumns } from "../../../index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import { queryDeep, withoutControls } from "../../../storybook/index.js";
import "./index.js";
import type { DataViewsTableProps } from "./types.js";

/** The table's own name, which the story states. */
type StoryArgs = Pick<DataViewsTableProps, "label">;

const meta = {
  title: "patterns/DataViews/Renderers/DataTable/Mixed records",
  component: "ds-data-views-table",
  tags: ["experimental"],
  decorators: [withAppScope],
  // The story supplies everything but the name itself, over records of its own:
  // the rest stays in the reference, and none of it is a value a control can
  // edit.
  argTypes: {
    label: { control: "text", type: { name: "string", required: true } },
    ...withoutControls(
      "provider",
      "getRowLabel",
      "renderStatus",
      "virtualization",
      "selectable",
      "settings",
      "messages",
      "labels",
      "id",
      "table-part",
    ),
    columns: {
      control: false,
      type: { name: "other", value: "DeclaredColumns", required: true },
    },
  },
} satisfies Meta<DataViewsTableProps>;

export default meta;
type Story = StoryObj<StoryArgs>;

/**
 * The instance columns: one over a nested field, one narrowing on the
 * record's type.
 */
const columns = createColumns({
  collection: workloadCollection,
  columns: [
    { field: "name" },
    { field: "type" },
    { field: "image" },
    { field: "cores" },
    { field: "host.region" },
    {
      id: "runs",
      header: "Runs",
      cell: ({ record }) =>
        record.type === "container"
          ? `from ${record.image}`
          : `on ${record.cores} cores`,
    },
  ],
});

const nameWorkload = (workload: Workload): string =>
  `${workload.name} (${workload.type})`;

/** The instances over a local source. */
const createInstances = () =>
  createDataViewsProvider({
    collection: workloadCollection,
    source: createArraySource({
      rows: storyWorkloads,
      collection: workloadCollection,
    }),
  });

/**
 * Records of several types: containers and virtual machines in one table.
 * Image applies to containers and Cores to virtual machines, so each draws a
 * dash, read as "Not applicable", where it does not apply, and each heading
 * is described by the types it applies to. Region reads a nested field by
 * its dot path. The Runs cell narrows on the record's type and reads the
 * field that type carries.
 */
export const MixedRecords: Story = {
  parameters: {
    docs: {
      source: {
        code: `import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-lit";
import "@canonical/dataviews-lit/DataViewsTable";
import { html } from "lit";
import { type Workload, workloads } from "./workloads.js";

const workloadCollection = createCollection({
  identify: (workload: Workload) => workload.id,
  fields: [
    { field: "name", kind: "text", label: "Name" },
    { field: "type", kind: "choices", label: "Type", options: ["container", "vm"] },
    { field: "image", kind: "text", label: "Image", appliesTo: ["container"] },
    { field: "cores", kind: "number", label: "Cores", min: 1, appliesTo: ["vm"] },
    { field: "host.region", kind: "text", label: "Region" },
  ],
  discriminator: "type",
});

const columns = createColumns({
  collection: workloadCollection,
  columns: [
    { field: "name" },
    { field: "type" },
    { field: "image" },
    { field: "cores" },
    { field: "host.region" },
    {
      id: "runs",
      header: "Runs",
      cell: ({ record }) =>
        record.type === "container"
          ? \`from \${record.image}\`
          : \`on \${record.cores} cores\`,
    },
  ],
});

const nameWorkload = (workload: Workload) => \`\${workload.name} (\${workload.type})\`;

const provider = createDataViewsProvider({
  collection: workloadCollection,
  source: createArraySource({ rows: workloads, collection: workloadCollection }),
});

export const page = html\`<ds-data-views-table
  .provider=\${provider}
  .columns=\${columns}
  .getRowLabel=\${nameWorkload}
  label="Instances"
  selectable
></ds-data-views-table>\`;`,
      },
    },
  },
  args: { label: "Instances" },
  render: ({ label }) =>
    html`<ds-data-views-table
      label=${label}
      selectable
      .provider=${useMemo(createInstances, [])}
      .columns=${columns}
      .getRowLabel=${nameWorkload}
    ></ds-data-views-table>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("checkbox", { name: "Select db (vm)" }),
    ).toBeVisible();
    await expect(canvas.getByText("from ubuntu/24.04")).toBeVisible();
    await expect(canvas.getByText("on 8 cores")).toBeVisible();
    await expect(canvas.getAllByRole("cell", { name: "eu-west" })).toHaveLength(
      3,
    );
    await expect(
      canvas.getAllByRole("cell", { name: "Not applicable" }),
    ).toHaveLength(6);
    await expect(
      canvas.getByRole("columnheader", { name: "Cores" }),
    ).toHaveAccessibleDescription("Applies to vm");
  },
};
