import { answerBehind } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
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
  createRestStorySource,
  readPaginationSummary,
  renderServerBacked,
  SERVER_BACKED_COLUMNS_CODE,
  SERVER_BACKED_ELEMENTS,
  SERVER_BACKED_FACETS,
  SERVER_BACKED_RENDER_CODE,
} from "../../storybook/machines/index.js";

const meta = {
  title: "Documentation/Data sources/REST API",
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

/** The consumer code every story here shows: the endpoint through TanStack Query. */
const code = showCode({
  elements: SERVER_BACKED_ELEMENTS,
  core: [
    "createPage",
    "createQuerySource",
    "declareCapabilities",
    "encodeQuery",
    "type Count",
    "type Facet",
  ],
  imports: [
    `import { QueryClient, QueryObserver } from "@tanstack/query-core";`,
  ],
  declarations: `${SERVER_BACKED_COLUMNS_CODE}

const nameMachine = (machine: Machine) => machine.name;

const queryClient = new QueryClient();
// Mounted, so its queries refetch when the window regains focus or the
// network reconnects.
queryClient.mount();

// What the endpoint runs: the parts offer this and nothing else.
const capabilities = declareCapabilities(machineCollection, {
  filter: {
    status: ["isAny", "isNone"],
    cores: ["gte", "lte"],
    name: ["is", "isNot", "contains", "notContains", "startsWith", "endsWith"],
    region: ["contains", "startsWith"],
  },
  search: ["name", "owner"],
  sort: {
    fields: ["name", "status", "cores", "region", "owner"],
    terms: 1,
    tiebreak: "opaque",
  },
  counts: { pageable: "exact", matched: "exact" },
  facets: ["status", "cores"],
});

type FacetValue = Extract<Facet, { kind: "values" }>["values"][number];

/** Whether a value is a JSON object. */
const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether a value is a count, of a kind the core names. */
const isCount = (value: unknown): value is Count =>
  isObject(value) &&
  (value["kind"] === "unknown" ||
    ((value["kind"] === "exact" || value["kind"] === "at-least") &&
      typeof value["value"] === "number"));

/** Whether a value is one value of a values facet, with its count. */
const isFacetValue = (value: unknown): value is FacetValue =>
  isObject(value) &&
  (typeof value["value"] === "string" ||
    typeof value["value"] === "number" ||
    value["value"] === true) &&
  isCount(value["count"]);

/** Whether a value is one end of a range facet. */
const isRangeEnd = (value: unknown): value is string | number | null =>
  value === null || typeof value === "string" || typeof value === "number";

/**
 * The facets an answer carries, read rather than trusted: a range with two
 * ends, or values each with a count, and anything else left out.
 */
const readAnsweredFacets = (
  answered: unknown,
): Readonly<Record<string, Facet>> | undefined => {
  if (!isObject(answered)) return undefined;
  const facets: Record<string, Facet> = {};
  for (const [field, facet] of Object.entries(answered)) {
    if (!isObject(facet)) continue;
    const { kind, min, max, values } = facet;
    if (kind === "range" && isRangeEnd(min) && isRangeEnd(max)) {
      facets[field] = { kind, min, max };
    } else if (kind === "values" && Array.isArray(values)) {
      facets[field] = { kind, values: values.filter(isFacetValue) };
    }
  }
  return facets;
};

const source = createQuerySource<Machine>({
  capabilities,
  queryKey: ["machines"],
  fetchPage: async ({ slice, window, facets }) => {
    const params = encodeQuery({
      schema: machineCollection.schema,
      slice,
      window,
    });
    // The endpoint computes a facet for each field named.
    for (const field of facets) params.append("facet", field);
    const response = await fetch(\`/api/machines?\${params}\`);
    // Read the answer, never trust it: a field of another shape is absent.
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      // A failure's message is what the table shows beside the rows.
      throw new Error(
        isObject(body) && typeof body["reason"] === "string"
          ? body["reason"]
          : response.statusText || \`the endpoint answered \${response.status}\`,
      );
    }
    if (!isObject(body)) {
      throw new Error("the endpoint answered without a JSON object");
    }
    if (!Array.isArray(body["items"])) {
      throw new Error("the endpoint answered without machines");
    }
    return createPage<Machine>({
      rows: body["items"],
      matched:
        typeof body["matched"] === "number" ? body["matched"] : undefined,
      facets: readAnsweredFacets(body["facets"]),
    });
  },
  createObserver: (query) => new QueryObserver(queryClient, query),
});`,
  provider: "source,",
  facets: SERVER_BACKED_FACETS,
  query: "page=1&size=5",
  render: SERVER_BACKED_RENDER_CODE,
});

/**
 * A REST endpoint through TanStack Query: every search, filter, ordering and
 * page is a request to the endpoint, which answers one page and counts
 * exactly. The query reaches it spelled as the URL grammar spells it.
 */
export const Answered: Story = {
  parameters: code,
  render: (args) =>
    renderServerBacked(args, { source: () => createRestStorySource("live") }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: "failed" }));
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
  },
};

/** A request the endpoint has not answered: the table says it is loading, and claims no count. */
export const Loading: Story = {
  parameters: code,
  render: (args) =>
    renderServerBacked(args, {
      source: () => createRestStorySource("unanswered"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeVisible();
    // Still loading once the endpoint has answered requests sent behind the
    // story's, with nothing failed: the request went to the endpoint that
    // never answers, not one that answered or refused it.
    await answerBehind("rest");
    await expect(canvas.getByText("Loading…")).toBeVisible();
    await expect(canvas.queryByText(/could not be loaded/)).toBeNull();
  },
};

/** An endpoint that fails every request: the reason it gives stands in place of the rows. */
export const Failed: Story = {
  parameters: code,
  render: (args) =>
    renderServerBacked(args, { source: () => createRestStorySource("down") }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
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
      source: () => createRestStorySource("first-page-only"),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await answerBehind("rest");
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
 * The endpoint orders by one term. A second term, Shift-added from a header,
 * is refused before any request is sent, and that header says why.
 */
export const SortLimitedToOneTerm: Story = {
  name: "Sort limited to one term",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, { source: () => createRestStorySource("live") }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    // Each header's button is looked for in its own header, not among every
    // button on the page.
    const host = canvas.getByRole("columnheader", { name: "Host" });
    const status = canvas.getByRole("columnheader", { name: "Status" });
    // One user holds Shift through the click, as a person would: separate
    // calls share no modifier state.
    const user = userEvent.setup();
    await user.click(within(host).getByRole("button", { name: "Host" }));
    await user.keyboard("{Shift>}");
    await user.click(within(status).getByRole("button", { name: "Status" }));
    await user.keyboard("{/Shift}");
    await expect(within(status).getByText(/^Sort unchanged/)).toHaveTextContent(
      "Sort unchanged: this source orders by at most 1 term.",
    );
    await expect(host).toHaveAttribute("aria-sort", "ascending");
  },
};

/**
 * Text a host must contain, typed into the filters: each edit is a request
 * the endpoint answers case-insensitively and literally, so `ELM` finds
 * `elm.example.com`. The owner has no text input: the endpoint cannot look
 * through it, and says so by leaving it out of what it declares.
 */
export const TextApplied: Story = {
  name: "Text applied",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, { source: () => createRestStorySource("live") }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    const host = canvas.getByRole("textbox", { name: "Host contains" });
    await expect(
      canvas.queryByRole("textbox", { name: "Owner contains" }),
    ).toBeNull();
    await userEvent.type(host, "ELM");
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing machine 1 out of 1",
      ),
    );
    await expect(
      canvas.getByRole("cell", { name: "elm.example.com" }),
    ).toBeVisible();
    await expect(readFocus()).toBe(host);
  },
};

/**
 * Counts beside the statuses, from the endpoint's facets: each is how many
 * machines matching the query hold that status, counted over every page.
 * Keeping the failed machines leaves the other statuses' counts where they
 * were, since a field's own restriction is lifted from its own facet; moving
 * the set to none-of keeps every machine that is not failed instead.
 */
export const CountsAndNoneOf: Story = {
  name: "Counts and none of",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, { source: () => createRestStorySource("live") }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    const status = canvas.getByRole("group", { name: "Status is any of" });
    await waitFor(() =>
      expect(
        within(status).getByRole("checkbox", { name: "failed" }),
      ).toHaveAccessibleDescription("3"),
    );
    await userEvent.click(
      within(status).getByRole("checkbox", { name: "failed" }),
    );
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await expect(
      within(status).getByRole("checkbox", { name: "running" }),
    ).toHaveAccessibleDescription("6");
    await userEvent.click(
      within(status).getByRole("button", {
        name: "Match none of these instead",
      }),
    );
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 9 machines",
      ),
    );
    const excluded = canvas.getByRole("group", { name: "Status is none of" });
    await expect(
      within(excluded).getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
  },
};

/**
 * Text a host name starts with: `B` keeps `birch.example.com` alone, where
 * text it contains would keep every host holding a `b`, chosen beside the
 * input.
 */
export const StartsWithApplied: Story = {
  name: "Starts with applied",
  parameters: code,
  render: (args) =>
    renderServerBacked(args, { source: () => createRestStorySource("live") }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "How Host matches" }),
      "startsWith",
    );
    const host = canvas.getByRole("textbox", { name: "Host starts with" });
    await expect(
      canvas.queryByRole("textbox", { name: "Owner starts with" }),
    ).toBeNull();
    await userEvent.type(host, "B");
    await answerBehind("rest");
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing machine 1 out of 1",
      ),
    );
    await expect(
      canvas.getByRole("cell", { name: "birch.example.com" }),
    ).toBeVisible();
  },
};
