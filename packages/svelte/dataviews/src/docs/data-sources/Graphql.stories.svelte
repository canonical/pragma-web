<script lang="ts" module>
  import { createMemoryNavigation } from "@canonical/dataviews-core";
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
  import createGraphQLStorySource from "../../storybook/sources/createGraphQLStorySource.js";
  import readPaginationSummary from "../../storybook/sources/readPaginationSummary.js";
  import ServerBackedMachines from "../../storybook/sources/ServerBackedMachines.svelte";
  import type { StoryWords } from "../../storybook/types.js";

  /**
   * A GraphQL endpoint through Relay: a forward connection that pages by cursor
   * and counts no rows.
   */
  const { Story } = defineMeta({
    title: "Documentation/Data sources/GraphQL API",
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
  createRelaySource,
  declareCapabilities,
  readSlice,
} from "@canonical/dataviews-core";
import { createOperationDescriptor } from "relay-runtime";
import MachinesQuery, {
  type MachinesQuery as MachinesOperation,
} from "./__generated__/MachinesQuery.graphql.js";
import { type Machine, machineCollection } from "./machines.js";
import { environment } from "./relay.js";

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

export const source = createRelaySource<MachinesOperation, Machine>({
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
    source: "source",
    query: SERVER_BACKED_QUERY,
    facets: SERVER_BACKED_FACETS,
    markup: SERVER_BACKED_MARKUP,
  });

  const playAnswered: Play = async ({ canvas }) => {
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
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeVisible();
    // Still loading once the endpoint has answered requests sent behind the
    // story's, with nothing failed: the request went to the endpoint that
    // never answers, not one that answered or refused it.
    await answerBehind("graphql");
    await expect(canvas.getByText("Loading…")).toBeVisible();
    await expect(canvas.queryByText(/could not be loaded/)).toBeNull();
  };

  const playFailed: Play = async ({ canvas }) => {
    await answerBehind("graphql");
    await expect(
      await canvas.findByText(
        "These machines could not be loaded: the machine inventory is unavailable.",
      ),
    ).toBeVisible();
  };

  const playFailedOverKeptRows: Play = async ({ canvas }) => {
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
  };

  const playUnreachablePage: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        /a forward connection reaches page 3 only from page 2/,
      ),
    ).toBeVisible();
  };

  const playTextApplied: Play = async ({ canvas }) => {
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
    await expect(host).toHaveFocus();
    // This endpoint declares `contains` on the owner, so the owner has one.
    await expect(
      canvas.getByRole("textbox", { name: "Owner contains" }),
    ).toBeVisible();
  };

  const playCountsAndNoneOf: Play = async ({ canvas }) => {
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
  };

  const playStartsWithApplied: Play = async ({ canvas }) => {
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
  };
</script>

<!-- A GraphQL endpoint through Relay: a forward connection that pages by cursor and counts nothing, so the bar says which items are on screen and never out of how many, and offers the next page only while there is one. -->
<Story name="Answered" exportName="Answered" play={playAnswered} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("live")} />{/snippet}
</Story>

<!-- A request the endpoint has not answered: the table says it is loading, and claims no count. -->
<Story name="Loading" exportName="Loading" play={playLoading} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("unanswered")} />{/snippet}
</Story>

<!-- An endpoint that fails every request: the reason it gives stands in place of the rows. -->
<Story name="Failed" exportName="Failed" play={playFailed} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("down")} />{/snippet}
</Story>

<!-- The next page fails: the rows already on screen stay, marked as no longer answering the query, under the reason the endpoint gives. -->
<Story name="Failed over kept rows" exportName="FailedOverKeptRows" play={playFailedOverKeptRows} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("first-page-only")} />{/snippet}
</Story>

<!-- A link to the third page, opened fresh: a forward connection reaches a page only through the one before it, so the source refuses the request before sending it and says why, rather than answering another page. -->
<Story name="Unreachable page" exportName="UnreachablePage" play={playUnreachablePage} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("live")} navigation={() => createMemoryNavigation({ params: "page=3&size=5" })} />{/snippet}
</Story>

<!-- Text a host must contain, typed into the filters: each edit is a request the endpoint answers case-insensitively and literally, so `ELM` finds `elm.example.com`. -->
<Story name="Text applied" exportName="TextApplied" play={playTextApplied} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("live")} />{/snippet}
</Story>

<!-- Counts beside the statuses, from the connection's facets: this endpoint counts no rows, yet counts what each status holds over every machine the query matches. Moving the kept failed machines to none-of keeps every machine that is not failed. -->
<Story name="Counts and none of" exportName="CountsAndNoneOf" play={playCountsAndNoneOf} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("live")} />{/snippet}
</Story>

<!-- Text an owner starts with: this endpoint looks through the owner, so its input offers starts with beside contains, while the region has text it contains and nothing else. `EX:I` keeps the machine owned by `ex:ivy`. -->
<Story name="Starts with applied" exportName="StartsWithApplied" play={playStartsWithApplied} parameters={code}>
  {#snippet template(args)}<ServerBackedMachines {...args} source={() => createGraphQLStorySource("live")} />{/snippet}
</Story>
