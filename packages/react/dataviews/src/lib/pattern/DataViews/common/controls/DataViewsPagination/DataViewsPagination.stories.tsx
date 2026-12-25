import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
  createRequestNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useCallback, useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, waitFor } from "storybook/test";
import {
  withAppScope,
  withMachineRoot,
} from "../../../../../../storybook/decorators/index.js";
import { showConsumerCode } from "../../../../../../storybook/machines/index.js";
import "../../../../../../storybook/noScripts.css";
import pickStoryWords from "../../../../../../storybook/pickStoryWords.js";
import type { StoryWords } from "../../../../../../storybook/types.js";
import { DataViewsTable } from "../../../index.js";
import DataViews from "../../../Provider.js";
import { createColumns } from "../../renderers/DataTable/index.js";
import Component from "./DataViewsPagination.js";
import type { DataViewsPaginationProps } from "./types.js";

const meta = {
  title: "patterns/DataViews/Controls/Pagination",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  args: {
    sizes: [5, 10, 25],
  },
} satisfies Meta<typeof Component>;

export default meta;
/** The part's own args: the story's root gives the provider, and the words come from the toolbar. */
type StoryPaginationProps = Omit<
  DataViewsPaginationProps,
  "provider" | "messages" | "labels"
> &
  StoryWords;

type Story = StoryObj<StoryPaginationProps>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});`;

const composition = `<DataViews provider={provider}>
  <DataViewsTable columns={columns} label="Machines" />
  <DataViewsPagination sizes={[5, 10, 25]} />
</DataViews>`;

/** A composed collection inside the story's root: its table and its pagination part. */
function ComposedMachines({
  messages: _words,
  ...args
}: StoryPaginationProps): ReactElement {
  return (
    <>
      <DataViewsTable columns={columns} label="Machines" />
      <Component {...args} />
    </>
  );
}

/** The query the filtered story starts on: failed machines only. */
const onlyFailed = "status=failed&page=1&size=5";

/**
 * In a composition: the part pages the root's provider and speaks its words.
 */
export const InAComposition: Story = {
  name: "In a composition",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    declarations: columnsCode,
    query: "page=1&size=5",
    render: composition,
  }),
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  render: (args) => <ComposedMachines {...args} />,
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.getByText("of 3 pages")).toBeInTheDocument();
  },
};

/**
 * A filtered total: the provider starts on a query keeping only failed
 * machines, the source counts three, and the part offers the one page they
 * fill. The total it shows is always the current query's.
 */
export const AFilteredTotal: Story = {
  name: "A filtered total",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    declarations: columnsCode,
    query: onlyFailed,
    render: composition,
  }),
  decorators: [withMachineRoot({ query: onlyFailed })],
  render: (args) => <ComposedMachines {...args} />,
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await expect(canvas.getByText("of 1 page")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Next page" }),
    ).toBeDisabled();
  },
};

/** The query the server-rendered stories stand on: page two of three. */
const pageTwo = "page=2&size=5";

/**
 * The composed table and its pagination as a server renders them over an
 * adapter, never hydrated, shown as a page with scripting disabled shows it.
 */
function ServerRenderedPagination({
  navigation,
  identifierPrefix,
  messages,
  ...args
}: StoryPaginationProps & {
  readonly navigation: () => NavigationAdapter;
  readonly identifierPrefix: string;
}): ReactElement {
  const [markup] = useState(() => {
    const provider = createDataViewsProvider({
      collection: machineCollection,
      source: createArraySource({
        rows: storyMachines,
        collection: machineCollection,
      }),
      navigation: navigation(),
    });
    return renderToString(
      <DataViews provider={provider} {...pickStoryWords({ messages })}>
        <ComposedMachines {...args} />
      </DataViews>,
      // A page shows both stories in one document, and each render numbers its
      // ids from the start.
      { identifierPrefix },
    );
  });
  // The server's markup, placed as a browser parses it: React keeps no
  // children here, so it never touches them.
  const place = useCallback(
    (element: HTMLDivElement) => {
      element.innerHTML = markup;
      return () => {
        element.replaceChildren();
      };
    },
    [markup],
  );
  return <div ref={place} className="no-scripts" />;
}

/**
 * No JavaScript, with an address: the server stands on the request. Each
 * reachable page is a link, and the page size and the page sit in GET forms
 * with their submits.
 */
export const NoJavaScriptHref: Story = {
  name: "No JavaScript, with an address",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    declarations: columnsCode,
    request: `/machines?${pageTwo}`,
    render: composition,
  }),
  render: (args) => (
    <ServerRenderedPagination
      {...args}
      identifierPrefix="href"
      navigation={() =>
        createRequestNavigation({
          url: `https://example.test/machines?${pageTwo}`,
        })
      }
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Next page" }),
    ).toHaveAttribute("href", "/machines?page=3&size=5");
    await expect(
      canvas.getByRole("combobox", { name: "Page" }),
    ).toHaveAttribute("name", "page");
  },
};

/**
 * No JavaScript, in memory: nothing to lead to. The selects show the page
 * and the size with no name and no submit, and the page buttons wait for
 * scripting.
 */
export const NoJavaScriptMemory: Story = {
  name: "No JavaScript, memory",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    declarations: columnsCode,
    query: pageTwo,
    render: composition,
  }),
  render: (args) => (
    <ServerRenderedPagination
      {...args}
      identifierPrefix="memory"
      navigation={() => createMemoryNavigation({ params: pageTwo })}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
    const page = canvas.getByRole("combobox", { name: "Page" });
    await expect(page).toHaveValue("2");
    await expect(page).not.toHaveAttribute("name");
  },
};
