<script lang="ts" module>
  import { answerBehind } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { withAppScope } from "../../storybook/decorators.js";
  import dropControls from "../../storybook/dropControls.js";
  import showConsumerCode from "../../storybook/showConsumerCode.js";
  import {
    SERVER_BACKED_COLUMNS_CODE,
    SERVER_BACKED_FACETS,
    SERVER_BACKED_MARKUP,
    SERVER_BACKED_QUERY,
  } from "../../storybook/sources/constants.js";
  import createExampleHandlers from "../../storybook/sources/createExampleHandlers.js";
  import createRestStorySource from "../../storybook/sources/createRestStorySource.js";
  import readPaginationSummary from "../../storybook/sources/readPaginationSummary.js";
  import ServerBackedMachines from "../../storybook/sources/ServerBackedMachines.svelte";
  import type { StoryWords } from "../../storybook/types.js";

  /**
   * A REST endpoint through TanStack Query: every search, filter, ordering and
   * page is a request the endpoint answers, one page at a time.
   */
  const { Story } = defineMeta({
    title: "Documentation/Data sources/REST API",
    tags: ["experimental"],
    component: DataViews as unknown as Component<StoryWords>,
    decorators: [withAppScope],
    argTypes: dropControls("provider"),
    // Every scenario at once, each under its own path: a story reaches the one
    // its source addresses, and the docs page draws them all together. Each
    // answer waits a moment, so the pending state is seen between them. The
    // Storybook MSW addon installs them before a story is first drawn.
    parameters: { msw: { handlers: createExampleHandlers({ latency: 300 }) } },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  /** The code every story here shows: the endpoint, in a module of its own. */
  const code = showConsumerCode({
    parts: ["DataViews", "createColumns"],
    columns: SERVER_BACKED_COLUMNS_CODE,
    imports: 'import { source } from "./source.js";',
    files: `// source.ts
import {
  type Count,
  createPage,
  createQuerySource,
  declareCapabilities,
  encodeQuery,
  type Facet,
} from "@canonical/dataviews-core";
import { QueryClient, QueryObserver } from "@tanstack/query-core";
import { type Machine, machineCollection } from "./machines.js";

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

const queryClient = new QueryClient();
// Mounted, so its queries refetch when the window regains focus or the
// network reconnects.
queryClient.mount();

type FacetValue = Extract<Facet, { kind: "values" }>["values"][number];

/** Whether a value is a JSON object. */
const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether a value is a count, of a kind the core names. */
const isCount = (value: unknown): value is Count =>
  isObject(value) &&
  (value.kind === "unknown" ||
    ((value.kind === "exact" || value.kind === "at-least") &&
      typeof value.value === "number"));

/** Whether a value is one value of a values facet, with its count. */
const isFacetValue = (value: unknown): value is FacetValue =>
  isObject(value) &&
  (typeof value.value === "string" ||
    typeof value.value === "number" ||
    value.value === true) &&
  isCount(value.count);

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

export const source = createQuerySource<Machine>({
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
        isObject(body) && typeof body.reason === "string"
          ? body.reason
          : response.statusText || \`the endpoint answered \${response.status}\`,
      );
    }
    if (!isObject(body)) {
      throw new Error("the endpoint answered without a JSON object");
    }
    if (!Array.isArray(body.items)) {
      throw new Error("the endpoint answered without machines");
    }
    return createPage<Machine>({
      rows: body.items,
      matched: typeof body.matched === "number" ? body.matched : undefined,
      facets: readAnsweredFacets(body.facets),
    });
  },
  createObserver: (query) => new QueryObserver(queryClient, query),
});`,
    source: "source",
    query: SERVER_BACKED_QUERY,
    facets: SERVER_BACKED_FACETS,
    markup: SERVER_BACKED_MARKUP,
  });

  const playAnswered: Play = async ({ canvas }) => {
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
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeVisible();
    // Still loading once the endpoint has answered requests sent behind the
    // story's, with nothing failed: the request went to the endpoint that
    // never answers, not one that answered or refused it.
    await answerBehind("rest");
    await expect(canvas.getByText("Loading…")).toBeVisible();
    await expect(canvas.queryByText(/could not be loaded/)).toBeNull();
  };

  const playFailed: Play = async ({ canvas }) => {
    await answerBehind("rest");
    await expect(
      await canvas.findByText(
        "These machines could not be loaded: the machine inventory is unavailable.",
      ),
    ).toBeVisible();
  };

  const playFailedOverKeptRows: Play = async ({ canvas }) => {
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
  };

  const playSortLimitedToOneTerm: Play = async ({ canvas }) => {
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
  };

  const playTextApplied: Play = async ({ canvas }) => {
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
    await expect(host).toHaveFocus();
  };

  const playCountsAndNoneOf: Play = async ({ canvas }) => {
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
  };

  const playStartsWithApplied: Play = async ({ canvas }) => {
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
  };
</script>

<!-- A REST endpoint through TanStack Query: every search, filter, ordering and page is a request to the endpoint, which answers one page and counts exactly. The query reaches it spelled as the URL grammar spells it. -->
<Story name="Answered" exportName="Answered" play={playAnswered} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("live")} />{/snippet}
</Story>

<!-- A request the endpoint has not answered: the table says it is loading, and claims no count. -->
<Story name="Loading" exportName="Loading" play={playLoading} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("unanswered")} />{/snippet}
</Story>

<!-- An endpoint that fails every request: the reason it gives stands in place of the rows. -->
<Story name="Failed" exportName="Failed" play={playFailed} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("down")} />{/snippet}
</Story>

<!-- The next page fails: the rows already on screen stay, marked as no longer answering the query, under the reason the endpoint gives. -->
<Story name="Failed over kept rows" exportName="FailedOverKeptRows" play={playFailedOverKeptRows} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("first-page-only")} />{/snippet}
</Story>

<!-- The endpoint orders by one term. A second term, Shift-added from a header, is refused before any request is sent, and that header says why. -->
<Story name="Sort limited to one term" exportName="SortLimitedToOneTerm" play={playSortLimitedToOneTerm} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("live")} />{/snippet}
</Story>

<!-- Text a host must contain, typed into the filters: each edit is a request the endpoint answers case-insensitively and literally, so `ELM` finds `elm.example.com`. The owner has no text input: the endpoint cannot look through it, and says so by leaving it out of what it declares. -->
<Story name="Text applied" exportName="TextApplied" play={playTextApplied} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("live")} />{/snippet}
</Story>

<!-- Counts beside the statuses, from the endpoint's facets: each is how many machines matching the query hold that status, counted over every page. Keeping the failed machines leaves the other statuses' counts where they were, since a field's own restriction is lifted from its own facet; moving the set to none-of keeps every machine that is not failed instead. -->
<Story name="Counts and none of" exportName="CountsAndNoneOf" play={playCountsAndNoneOf} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("live")} />{/snippet}
</Story>

<!-- Text a host name starts with: `B` keeps `birch.example.com` alone, where text it contains would keep every host holding a `b`, chosen beside the input. -->
<Story name="Starts with applied" exportName="StartsWithApplied" play={playStartsWithApplied} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createRestStorySource("live")} />{/snippet}
</Story>
