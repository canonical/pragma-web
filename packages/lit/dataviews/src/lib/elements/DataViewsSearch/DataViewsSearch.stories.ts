import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor } from "storybook/test";
import { createColumns, observe } from "../../../index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import {
  queryDeep,
  type StoryProviderConfig,
  type StoryWords,
  showCode,
  useStoryProvider,
} from "../../../storybook/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { DataViewsSearchProps } from "./types.js";

/** The part's properties, and the words the story's root speaks. */
type StoryArgs = DataViewsSearchProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/Search",
  tags: ["experimental"],
  component: "ds-data-views-search",
  decorators: [withAppScope],
  args: {
    label: "Search machines",
  },
  argTypes: {
    label: { control: "text" },
    placeholder: { control: "text" },
    autocomplete: { control: "text" },
    description: { control: "text" },
    messages: { control: false },
  },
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

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});`;

const composition = `<ds-data-views .provider=\${provider}>
  <ds-data-views-search label="Search machines"></ds-data-views-search>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
</ds-data-views>`;

const ELEMENTS = ["DataViews", "DataViewsSearch", "DataViewsTable"];

/** The query the location carries, shown the way an address bar would. */
const renderLocation = (navigation: NavigationAdapter): TemplateResult =>
  html`<p
    ><output aria-label="Location"
      >${observe(
        {
          get: () => `/machines?${navigation.read()}`,
          subscribe: navigation.subscribe,
        },
        (location) => location,
      )}</output
    ></p
  >`;

/** A composed collection: a root, its search and its table, in its words. */
const renderSearched = (
  args: StoryArgs,
  config: StoryProviderConfig = {},
): TemplateResult => {
  const provider = useStoryProvider(config);
  return html`<ds-data-views .provider=${provider} .messages=${args.messages}
    ><ds-data-views-search
      label=${args.label ?? nothing}
      placeholder=${args.placeholder ?? nothing}
      autocomplete=${args.autocomplete ?? nothing}
      description=${args.description ?? nothing}
    ></ds-data-views-search
    >${
      config.navigation === undefined
        ? nothing
        : renderLocation(config.navigation)
    }<ds-data-views-table
      label="Machines"
      .columns=${columns}
    ></ds-data-views-table
  ></ds-data-views>`;
};

/** The table's record rows: every row but the header's. */
const countRecordRows = (canvas: ReturnType<typeof queryDeep>): number =>
  canvas.getAllByRole("row").length - 1;

/** The query the provider starts on: hosts and owners matching "ex:a". */
const searchingAna = "q=ex:a";

/**
 * Default: one labelled search input over the collection's search, which
 * this source reads across host names and owners. Nothing is applied, so
 * every machine shows.
 */
export const Default: Story = {
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    render: composition,
  }),
  render: (args) => renderSearched(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const input = canvas.getByRole("searchbox", { name: "Search machines" });
    await expect(input).toHaveValue("");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(12));
    // In memory there is nowhere to submit to, so no submit is drawn, and
    // every edit applies as it is typed.
    await expect(
      canvas.queryByText("Search", { selector: "button" }),
    ).toBeNull();
    await userEvent.type(input, "birch");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  },
};

/**
 * A search applied: the provider started on a query searching for `ex:a`,
 * and the input shows it. The input is the applied search, not a draft of
 * it: there is no second query to apply or keep in step.
 */
export const SearchApplied: Story = {
  name: "Search applied",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: searchingAna,
    render: composition,
  }),
  render: (args) => renderSearched(args, { query: searchingAna }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("searchbox", { name: "Search machines" }),
    ).toHaveValue("ex:a");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  },
};

/**
 * The search in the URL: with a location, every keystroke applies at once
 * and is written to the query string, each write replacing the entry rather
 * than pushing one. A memory location stands in for the browser's here, so
 * the writes show and the history stack does not. Back restores the applied
 * search into the input, because the input shows the applied search and
 * nothing else.
 */
export const SearchInTheUrl: Story = {
  name: "Search in the URL",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    provider: `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  }),
  navigation: createWindowNavigation({ platform }),`,
    render: composition,
  }),
  render: (args) =>
    renderSearched(args, {
      // A memory location stands in for the browser's here, so the story
      // never moves the page's own address.
      navigation: useMemo(() => createMemoryNavigation(), []),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const input = canvas.getByRole("searchbox", { name: "Search machines" });
    await userEvent.type(input, "elm");
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        "/machines?q=elm&page=1&size=50",
      ),
    );
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  },
};
