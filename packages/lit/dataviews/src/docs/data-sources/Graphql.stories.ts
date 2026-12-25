import { createMemoryNavigation } from "@canonical/dataviews-core";
import { answerBehind } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { DataViewsProps } from "../../index.js";
import { withAppScope } from "../../storybook/decorators/index.js";
import {
  queryDeep,
  readFocus,
  type StoryWords,
  showCode,
  withoutControls,
} from "../../storybook/index.js";
import {
  createExampleHandlers,
  createGraphQLStorySource,
  readPaginationSummary,
  renderServerBacked,
  SERVER_BACKED_COLUMNS_CODE,
  SERVER_BACKED_ELEMENTS,
  SERVER_BACKED_FACETS,
  SERVER_BACKED_RENDER_CODE,
} from "../../storybook/machines/index.js";

const meta = {
  title: "Documentation/Data sources/GraphQL API",
  tags: ["experimental"],
  component: "ds-data-views",
  decorators: [withAppScope],
  argTypes: {
    provider: {
      control: false,
      type: { name: "other", value: "DataViewsProvider", required: true },
    },
    ...withoutControls("labels", "default-slot"),
  },
  // Every scenario at once, each under its own path: a story reaches the one
  // its source addresses, and the docs page draws them all together. Each
  // answer waits a moment, so the pending state is seen between them. The
  // Storybook MSW addon installs them before a story first renders.
  parameters: { msw: { handlers: createExampleHandlers({ latency: 300 }) } },
} satisfies Meta<DataViewsProps>;

export default meta;
type Story = StoryObj<StoryWords>;

/** The consumer code every story here shows: the endpoint through Relay. */
const code = showCode({
  elements: SERVER_BACKED_ELEMENTS,
  core: ["createRelaySource", "declareCapabilities", "readSlice"],
  imports: [
    `import { createOperationDescriptor } from "relay-runtime";`,
    `import MachinesQuery, {
  type MachinesQuery as MachinesOperation,
} from "./__generated__/MachinesQuery.graphql.js";`,
    `import { environment } from "./relay.js";`,
  ],
  declarations: `${SERVER_BACKED_COLUMNS_CODE}

const nameMachine = (machine: Machine) => machine.name;

// What the endpoint runs: the parts offer this and nothing else.
const capabilities = declareCapabilities(machineCollection, {
  filter: {
    status: ["isAny", "isNone"],
    cores: ["gte", "lte"],
    name: ["is", "isNot", "contains", "notContains", "startsWith", "endsWith"],
    region: ["contains"],
    owner: ["contains", "startsWith"],
  },
  search: ["name", "owner"],
  sort: {
    fields: ["name", "status", "cores", "region", "owner"],
    terms: 1,
    tiebreak: "opaque",
  },
  pagination: { kind: "cursor", backward: false, durable: false },
  facets: ["status", "cores"],
});

const source = createRelaySource<MachinesOperation, Machine>({
  capabilities,
  environment,
  buildOperation: ({ slice, first, after, facets }) => {
    const { filters, search, sort } = readSlice(machineCollection, slice);
    return createOperationDescriptor(MachinesQuery, {
      first,
      after,
      where: {
        status:
          filters.status?.isAny === undefined ? null : [...filters.status.isAny],
        statusIsNone:
          filters.status?.isNone === undefined
            ? null
            : [...filters.status.isNone],
        coresGte: filters.cores?.gte ?? null,
        coresLte: filters.cores?.lte ?? null,
        nameIs: filters.name?.is ?? null,
        nameIsNot: filters.name?.isNot ?? null,
        nameContains: filters.name?.contains ?? null,
        nameNotContains: filters.name?.notContains ?? null,
        nameStartsWith: filters.name?.startsWith ?? null,
        nameEndsWith: filters.name?.endsWith ?? null,
        regionContains: filters.region?.contains ?? null,
        ownerContains: filters.owner?.contains ?? null,
        ownerStartsWith: filters.owner?.startsWith ?? null,
        search,
      },
      orderBy: sort.map(({ field, direction }) => ({
        field,
        direction: direction === "asc" ? "ASC" : "DESC",
      })),
      facets: [...facets],
    });
  },
  readConnection: (data) => data.machines,
});`,
  provider: "source,",
  facets: SERVER_BACKED_FACETS,
  query: "page=1&size=5",
  render: SERVER_BACKED_RENDER_CODE,
});

/**
 * A GraphQL endpoint through Relay: a forward connection that pages by
 * cursor and counts nothing, so the bar says which items are on screen and
 * never out of how many, and offers the next page only while there is one.
 */
export const Answered: Story = {
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("live"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("graphql");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await answerBehind("graphql");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 6–10 machines",
      ),
    );
  },
};

/** A request the endpoint has not answered: the table says it is loading, and claims no count. */
export const Loading: Story = {
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("unanswered"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeVisible();
    // Still loading once the endpoint has answered requests sent behind the
    // story's, with nothing failed: the request went to the endpoint that
    // never answers, not one that answered or refused it.
    await answerBehind("graphql");
    await expect(canvas.getByText("Loading…")).toBeVisible();
    await expect(canvas.queryByText(/could not be loaded/)).toBeNull();
  },
};

/** An endpoint that fails every request: the reason it gives stands in place of the rows. */
export const Failed: Story = {
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("down"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("graphql");
    await expect(
      await canvas.findByText(
        "These machines could not be loaded: the machine inventory is unavailable.",
      ),
    ).toBeVisible();
  },
};

/**
 * The next page fails: the rows already on screen stay, marked as no longer
 * answering the query, under the reason the endpoint gives.
 */
export const FailedOverKeptRows: Story = {
  name: "Failed over kept rows",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("first-page-only"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("graphql");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await answerBehind("graphql");
    await expect(
      await canvas.findByText(
        /These machines do not match the current query: the machines past the first page are unavailable/,
      ),
    ).toBeVisible();
    await expect(canvas.getByRole("table")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    await expect(
      canvas.getByRole("cell", { name: "alder.example.com" }),
    ).toBeVisible();
  },
};

/**
 * A link to the third page, opened fresh: a forward connection reaches a
 * page only through the one before it, so the source refuses the request
 * before sending it and says why, rather than answering another page.
 */
export const UnreachablePage: Story = {
  name: "Unreachable page",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("live"),
      // A memory location stands in for the browser's here, so the story
      // never moves the page's own address.
      navigation: useMemo(
        () => createMemoryNavigation({ params: "page=3&size=5" }),
        [],
      ),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByText(
        /a forward connection reaches page 3 only from page 2/,
      ),
    ).toBeVisible();
  },
};

/**
 * Text a host must contain, typed into the filters: each edit is a request
 * the endpoint answers case-insensitively and literally, so `ELM` finds
 * `elm.example.com`.
 */
export const TextApplied: Story = {
  name: "Text applied",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("live"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("graphql");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 machines",
      ),
    );
    const host = canvas.getByRole("textbox", { name: "Host contains" });
    await userEvent.type(host, "ELM");
    await answerBehind("graphql");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing machine 1",
      ),
    );
    await expect(
      canvas.getByRole("cell", { name: "elm.example.com" }),
    ).toBeVisible();
    await expect(readFocus()).toBe(host);
    // This endpoint declares `contains` on the owner, so the owner has one.
    await expect(
      canvas.getByRole("textbox", { name: "Owner contains" }),
    ).toBeVisible();
  },
};

/**
 * Counts beside the statuses, from the connection's facets: this endpoint
 * counts no rows, yet counts what each status holds over every machine the
 * query matches. Moving the kept failed machines to none-of keeps every
 * machine that is not failed.
 */
export const CountsAndNoneOf: Story = {
  name: "Counts and none of",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("live"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const status = canvas.getByRole("group", { name: "Status is any of" });
    await answerBehind("graphql");
    await waitFor(() =>
      expect(
        within(status).getByRole("checkbox", { name: "failed" }),
      ).toHaveAccessibleDescription("3"),
    );
    await userEvent.click(
      within(status).getByRole("checkbox", { name: "failed" }),
    );
    await answerBehind("graphql");
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "alder.example.com" }),
      ).toBeNull(),
    );
    await userEvent.click(
      within(status).getByRole("button", {
        name: "Match none of these instead",
      }),
    );
    await answerBehind("graphql");
    await waitFor(() =>
      expect(
        canvas.getByRole("cell", { name: "alder.example.com" }),
      ).toBeVisible(),
    );
    const excluded = canvas.getByRole("group", { name: "Status is none of" });
    await expect(
      within(excluded).getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
  },
};

/**
 * Text an owner starts with: this endpoint looks through the owner, so its
 * input offers starts with beside contains, while the region has text it
 * contains and nothing else. `EX:I` keeps the machine owned by `ex:ivy`.
 */
export const StartsWithApplied: Story = {
  name: "Starts with applied",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createGraphQLStorySource("live"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("graphql");
    await userEvent.selectOptions(
      await canvas.findByRole("combobox", { name: "How Owner matches" }),
      "startsWith",
    );
    const owner = canvas.getByRole("textbox", { name: "Owner starts with" });
    // The region declares one operator, so it offers no choice.
    await expect(
      canvas.queryByRole("combobox", { name: "How Region matches" }),
    ).toBeNull();
    await userEvent.type(owner, "EX:I");
    await answerBehind("graphql");
    await waitFor(() =>
      expect(
        canvas.getByRole("cell", { name: "ironwood.example.com" }),
      ).toBeVisible(),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "alder.example.com" }),
      ).toBeNull(),
    );
  },
};
