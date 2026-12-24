import type { Source, SourceRefusal } from "@canonical/dataviews-core";
import {
  createEmptySource,
  createFailingSource,
  createMachineSource,
  createPendingSource,
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns } from "../../../index.js";
import "../../../lib/elements/DataViewsPagination/index.js";
import "../../../lib/elements/DataViewsSearch/index.js";
import "../../../lib/elements/DataViewsTable/index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  queryDeep,
  type StoryWords,
  useStoryProvider,
} from "../../../storybook/index.js";
import ConnectedRecordList from "./common/ConnectedRecordList.js";
import PlainList from "./common/PlainList.js";
import RecordList from "./common/RecordList.js";
import StatusList from "./common/StatusList.js";

const meta = {
  title: "Documentation/Guides/Build your own renderer",
  component: "docs-record-list",
  decorators: [withAppScope],
  argTypes: {
    messages: { control: false },
  },
  // The tutorial page is this folder's documentation.
  tags: ["!autodocs", "experimental"],
} satisfies Meta<StoryWords>;

export default meta;
type Story = StoryObj<StoryWords>;

/** A machine, as the tutorial's lists name it. */
const nameMachine = (machine: Machine): string => machine.name;

/**
 * One of the guide's own elements, made once for the story and handed its
 * properties each time the story is drawn.
 */
const useList = <TList extends HTMLElement>(
  List: new () => TList,
  properties: Partial<TList>,
): TList =>
  Object.assign(
    useMemo(() => new List(), []),
    properties,
  );

/** A source that refuses every ordering while its index rebuilds. */
const createRebuildingSource = (): Source<Machine> => {
  const refusal: SourceRefusal = {
    part: "sort",
    code: "unsupported-combination",
    field: "name",
    operator: null,
    reason: "the index is rebuilding",
  };
  return {
    ...createMachineSource(),
    listRefusals: (query) => (query.slice.sort.length > 0 ? [refusal] : []),
  };
};

/** Step 1: one list item per row on the page, and nothing else. */
export const APlainList: Story = {
  name: "A plain list",
  render: () =>
    html`${useList(PlainList, {
      label: "Machines",
      provider: useStoryProvider({ query: "page=1&size=5" }),
      nameRecord: nameMachine,
    })}`,
};

/** The second step's list, over a source that puts it in one status. */
const renderStatus =
  (
    source: () => Source<Machine>,
    query = "page=1&size=5",
  ): NonNullable<Story["render"]> =>
  ({ messages }) =>
    html`${useList(StatusList, {
      label: "Machines",
      provider: useStoryProvider({ source, query }),
      nameRecord: nameMachine,
      messages,
    })}`;

/** Step 2: the source has not answered yet, so the list says it is loading. */
export const StatusLoading: Story = {
  name: "Status loading",
  render: renderStatus(createPendingSource),
};

/** Step 2: the source failed, and its reason stands in place of the rows. */
export const StatusFailed: Story = {
  name: "Status failed",
  render: renderStatus(createFailingSource),
};

/** Step 2: the collection holds nothing yet. */
export const StatusNoData: Story = {
  name: "Status no data",
  render: renderStatus(createEmptySource),
};

/** Step 2: the search matches no machine. */
export const StatusNoMatch: Story = {
  name: "Status no match",
  render: renderStatus(createMachineSource, "q=nothing-matches&page=1&size=5"),
};

/** The third step's list, over a source that runs its sort or refuses it. */
const renderSelectable =
  (
    source: () => Source<Machine> = createMachineSource,
  ): NonNullable<Story["render"]> =>
  ({ messages }) =>
    html`${useList(RecordList, {
      label: "Machines",
      selectable: true,
      provider: useStoryProvider({ source, query: "page=1&size=5" }),
      nameRecord: nameMachine,
      sortBy: { field: "name", label: "Sort by host" },
      messages,
    })}`;

/** Step 3: a checkbox per record, and a sort the source can run. */
export const SelectionAndSort: Story = {
  name: "Selection and sort",
  render: renderSelectable(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const descending = await canvas.findByRole("button", {
      name: "Sort descending",
    });
    await userEvent.click(descending);
    await waitFor(() =>
      expect(descending).toHaveAttribute("aria-pressed", "true"),
    );
  },
};

/** Step 3: the source refuses the sort, and the list says why. */
export const SortRefused: Story = {
  name: "Sort refused",
  render: renderSelectable(createRebuildingSource),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Sort ascending" }),
    );
    const said = within(
      canvas.getByRole("group", { name: "Sort by host" }),
    ).getByRole("status");
    await waitFor(() =>
      expect(said).toHaveTextContent(
        "Sort unchanged: the index is rebuilding.",
      ),
    );
  },
};

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
  ],
});

/**
 * Step 4: the connected twin inside a root, beside the root's table. The
 * search and the pagination move both, and a record selected in one is
 * selected in the other.
 */
export const ConnectedTwin: Story = {
  name: "Connected twin",
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  // The twin takes its words itself, as the standalone list does.
  render: ({ messages }) =>
    html`<ds-data-views-search label="Search machines"></ds-data-views-search
      >${useList(ConnectedRecordList, {
        label: "Machines",
        selectable: true,
        nameRecord: nameMachine,
        messages,
      })}<ds-data-views-table
        label="Machine table"
        selectable
        .columns=${columns}
        .getRowLabel=${nameMachine}
      ></ds-data-views-table
      ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const list = within(
      await canvas.findByRole("region", { name: "Machines" }),
    );
    const [first] = await list.findAllByRole("checkbox");
    if (first === undefined) {
      throw new Error("the list drew no checkbox");
    }
    await userEvent.click(first);
    const table = within(canvas.getByRole("table", { name: "Machine table" }));
    await waitFor(() =>
      expect(
        table.getByRole("checkbox", {
          name: first.getAttribute("aria-label") ?? "",
        }),
      ).toBeChecked(),
    );
  },
};
