import {
  createAddressedNavigation,
  createPendingSource,
  createUncountedSource,
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import {
  withAppScope,
  withScrollingFrame,
} from "../../../storybook/decorators/index.js";
import getHiddenButton from "../../../storybook/getHiddenButton.js";
import type {
  MachineFields,
  MachineProvider,
  MachineProviderConfig,
} from "../../../storybook/machines/index.js";
import {
  showConsumerCode,
  useMachineProvider,
} from "../../../storybook/machines/index.js";
import pickStoryWords from "../../../storybook/pickStoryWords.js";
import type { StoryWords } from "../../../storybook/types.js";
import {
  DataViewsPagination as Component,
  type DataViewsPaginationProps,
} from "../../pattern/DataViews/common/controls/DataViewsPagination/index.js";
import { createColumns } from "../../pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../pattern/DataViews/common/renderers/DataViewsTable/index.js";

const meta = {
  title: "subcomponents/PaginationBar",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  args: {
    sizes: [5, 10, 25],
  },
  argTypes: {
    provider: { control: false },
  },
} satisfies Meta<typeof Component>;

export default meta;
/** The part's own args: each story builds the provider it gives. */
type StoryPaginationProps = Omit<
  DataViewsPaginationProps<MachineFields, Machine>,
  "provider" | "messages" | "labels"
> &
  StoryWords;

type Story = StoryObj<StoryPaginationProps>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "owner", header: "Owner" },
  ],
});`;

const pageCode = `<>
  <DataViewsTable provider={provider} columns={columns} label="Machines" />
  <DataViewsPagination provider={provider} sizes={[5, 10, 25]} />
</>`;

/**
 * The machines five to a page, the table and its bar over one provider,
 * both speaking the story's messages.
 */
function MachinesPage({
  options,
  ...args
}: StoryPaginationProps & {
  readonly options?: MachineProviderConfig | undefined;
}): ReactElement {
  const provider = useMachineProvider({
    query: "page=1&size=5",
    ...options,
  });
  return (
    <>
      <DataViewsTable
        provider={provider}
        columns={columns}
        label="Machines"
        {...pickStoryWords(args)}
      />
      <Component {...args} provider={provider} />
    </>
  );
}

const renderWith =
  (options?: MachineProviderConfig): NonNullable<Story["render"]> =>
  (args) => <MachinesPage {...args} options={options} />;

const goTo =
  (page: number) =>
  (provider: MachineProvider): void => {
    provider.store.query.navigateWindow({ page });
  };

/** The canvas a story's play function queries. */
type StoryCanvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

/** Assert which of the bar's buttons may be pressed, first to last. */
const expectAvailable = async (
  canvas: StoryCanvas,
  available: readonly boolean[],
): Promise<void> => {
  const names = ["First page", "Previous page", "Next page", "Last page"];
  for (const [at, name] of names.entries()) {
    const button = canvas.getByRole("button", { name });
    await (available.at(at)
      ? expect(button).toBeEnabled()
      : expect(button).toBeDisabled());
  }
};

/**
 * First page: twelve machines, five to a page. The summary counts the rows on
 * screen out of the filtered total, the page select offers the three pages
 * that total makes, and there is nothing before the first page to go to.
 */
export const FirstPage: Story = {
  name: "First page",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    declarations: columnsCode,
    query: "page=1&size=5",
    render: pageCode,
  }),
  render: renderWith(),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.getByText("of 3 pages")).toBeInTheDocument();
    await expectAvailable(canvas, [false, false, true, true]);
  },
};

/** A middle page: every destination is open. */
export const MiddlePage: Story = {
  name: "Middle page",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    declarations: columnsCode,
    query: "page=1&size=5",
    prepare: "provider.store.query.navigateWindow({ page: 2 });",
    render: pageCode,
  }),
  render: renderWith({ prepare: goTo(2) }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 6–10 out of 12 machines",
      ),
    );
    await expectAvailable(canvas, [true, true, true, true]);
  },
};

/**
 * Last page: two machines are left, and the summary says so. Nothing lies
 * beyond the last page, so Next and Last are unavailable.
 */
export const LastPage: Story = {
  name: "Last page",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    declarations: columnsCode,
    query: "page=1&size=5",
    prepare: "provider.store.query.navigateWindow({ page: 3 });",
    render: pageCode,
  }),
  render: renderWith({ prepare: goTo(3) }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 11–12 out of 12 machines",
      ),
    );
    await expectAvailable(canvas, [true, true, false, false]);
  },
};

/**
 * Real destinations: with the query in the URL, every page the bar can reach
 * is a link the provider's encoder spelled, so paging works before any
 * script runs and a page opens in a new tab like any other link. Once
 * scripting is enabled a plain click pages in place instead of navigating.
 * The page size and the page select sit in GET forms whose submit controls
 * are hidden once scripting is enabled. A memory adapter that spells hrefs
 * stands in for the browser's here, so the story never moves this page's
 * own address.
 */
export const RealDestinations: Story = {
  name: "Real destinations",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    core: ["createWindowNavigation"],
    imports: `import { machineCollection, machines } from "./machines.js";
import { platform } from "./router.js";`,
    declarations: columnsCode,
    navigation: "createWindowNavigation({ platform })",
    query: "page=1&size=5",
    render: pageCode,
  }),
  render: function RenderRealDestinations(args) {
    const [navigation] = useState(createAddressedNavigation);
    return <MachinesPage {...args} options={{ navigation }} />;
  },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    const next = canvas.getByRole("link", { name: "Next page" });
    await expect(next).toHaveAttribute("href", "/machines?page=2&size=5");
    await expect(
      canvas.getByRole("link", { name: "Last page" }),
    ).toHaveAttribute("href", "/machines?page=3&size=5");
    // Scripting is enabled here: the forms' submit controls are hidden.
    await expect(getHiddenButton(canvas, "Go to page")).not.toBeVisible();
    // A plain click pages in place.
    await userEvent.click(next);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 6–10 out of 12 machines",
      ),
    );
    await expect(
      canvas.getByRole("link", { name: "Previous page" }),
    ).toHaveAttribute("href", "/machines?page=1&size=5");
  },
};

/**
 * Without a count: a source that pages without counting publishes no total,
 * so the bar invents none. The summary counts only the rows on screen, no
 * page total shows, and Last is unavailable. Next is offered while the page
 * is full, which is the only evidence there may be another.
 */
export const WithoutACount: Story = {
  name: "Without a count",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    imports: `import { machineCollection, machinesApi } from "./machines.js";`,
    declarations: `${columnsCode}

// A source over the machine collection whose capabilities declare every
// count "unknown": each page arrives with no total, as from a backend that
// pages without counting.`,
    source: "machinesApi",
    query: "page=1&size=5",
    render: pageCode,
  }),
  render: renderWith({ source: createUncountedSource }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 machines",
      ),
    );
    await expect(canvas.queryByText(/^of /)).toBeNull();
    await expectAvailable(canvas, [false, false, true, false]);
  },
};

/**
 * Loading: the source has been asked and never answers. The bar claims no
 * count and no total it does not have, and offers no page it cannot reach.
 */
export const Loading: Story = {
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    declarations: `${columnsCode}

// Shown while the source has not answered its first request.`,
    query: "page=1&size=5",
    render: pageCode,
  }),
  render: renderWith({ source: createPendingSource }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeInTheDocument();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(
      canvas
        .getAllByRole("option", { name: "1" })
        .map((option) => option.closest("select")?.getAttribute("aria-label")),
    ).toContain("Page");
    await expect(
      canvas.getByRole("combobox", { name: "Page" }).querySelectorAll("option"),
    ).toHaveLength(1);
    await expectAvailable(canvas, [false, false, false, false]);
  },
};

/**
 * Sticky: every machine on one page, in a frame too short to show them all.
 * The frame scrolls, and the bar stays at its bottom edge over the rows
 * passing beneath it.
 */
export const StickyInAScrollingFrame: Story = {
  name: "Sticky in a scrolling frame",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    declarations: columnsCode,
    render: `<div style={{ maxHeight: "16rem", overflow: "auto" }}>
  <DataViewsTable provider={provider} columns={columns} label="Machines" />
  <DataViewsPagination provider={provider} sizes={[5, 10, 25]} />
</div>`,
  }),
  decorators: [withScrollingFrame("16rem")],
  render: renderWith({ query: "page=1&size=25" }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–12 out of 12 machines",
      ),
    );
    const bar = canvas.getByRole("navigation", { name: "Pagination" });
    const frame = bar.parentElement;
    if (frame === null) {
      throw new Error("expected the scrolling frame");
    }
    await expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight);
    await expect(
      Math.abs(
        bar.getBoundingClientRect().bottom -
          frame.getBoundingClientRect().bottom,
      ),
    ).toBeLessThanOrEqual(1);
  },
};
