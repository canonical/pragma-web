<script lang="ts" module>
  import {
    createArraySource,
    createCollection,
    createDataViewsProvider,
    createRequestNavigation,
    createWindowNavigation,
  } from "@canonical/dataviews-core";
  import {
    createSourceWithoutCores,
    type Machine,
    machineCollection,
    spareMachineCollection,
    spareMachines,
    storyMachines,
  } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import createStoryProvider from "../../../storybook/createStoryProvider.js";
  import { withAppScope } from "../../../storybook/decorators.js";
  import FilteredRecords from "../../../storybook/FilteredRecords.svelte";
  import {
    columns,
    filtersAloneMarkup,
    markup,
    primaryMarkup,
    regionCollectionCode,
    spareCode,
    spareColumns as spareColumnsCode,
    spellSpareMarkup,
    withoutCoresCode,
  } from "../../../storybook/filtersCode.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type { MachineProviderConfig } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import DataViewsFilters from "./DataViewsFilters.svelte";

  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/Filters",
    tags: ["experimental"],
    component: DataViewsFilters,
    decorators: [withAppScope],
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;
  type Canvas = Parameters<Play>[0]["canvas"];

  const machineColumns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "cores", header: "Cores" },
      { field: "owner", header: "Owner" },
    ],
  });

  const parts = ["DataViews"];

  /** Builds a story's provider over the machines. */
  const over = (options?: MachineProviderConfig) => () =>
    createStoryProvider(options);

  /** The table's record rows: every row but the header's. */
  const countRecordRows = (canvas: Canvas) =>
    canvas.getAllByRole("row").length - 1;

  /** The query the provider starts on: only failed machines. */
  const onlyFailed = "status=failed";
  /** The query the provider starts on: machines with at least sixteen cores. */
  const atLeastSixteenCores = "cores__gte=16";
  /** Two lower bounds on cores, both in force. */
  const twoLowerBounds = "cores__gte=16&cores__gte__1=4";
  /** Every machine that is not failed. */
  const noneFailed = "status__isNone=failed";
  /** The fields whose facets the faceted stories ask the source for. */
  const facets = ["status", "cores"] as const;

  /**
   * A platform standing at an address, so the story never moves the page's
   * own.
   */
  const standAt = (address: string) => () => {
    let location = address;
    return createWindowNavigation({
      platform: {
        getLocation: () => location,
        navigate: (url) => {
          location = new URL(url, location).href;
        },
        subscribe: () => () => {},
      },
    });
  };

  /** The spare machines' columns: the host, its memory and its owner. */
  const spareColumns = createColumns({
    collection: spareMachineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "memory", header: "Memory" },
      { field: "owner", header: "Owner" },
    ],
  });

  /** The filters over the spare machines, as a page of their own. */
  const SpareFilters = FilteredRecords<
    typeof spareMachineCollection.schema.fields,
    (typeof spareMachines)[number],
    object
  >;

  /** Builds a provider over the spare machines, in memory or at an address. */
  const overSpares = (start: { query: string } | { href: string }) => () =>
    createDataViewsProvider({
      collection: spareMachineCollection,
      source: createArraySource({
        rows: spareMachines,
        collection: spareMachineCollection,
      }),
      ...("href" in start
        ? { navigation: createRequestNavigation({ url: start.href }) }
        : { initialState: { query: start.query } }),
    });

  /**
   * Hosts not containing `db` and ending with `.com`, at least 8 GiB of
   * memory, tagged both `ex-gpu` and `ex-nvme`.
   */
  const newOperators =
    "name__notContains=db&name__endsWith=.com&memory__gte=8192&tags=ex-gpu&tags__isAny__1=ex-nvme";
  /** A clause on each new operator, for a page without scripts. */
  const newOperatorsWithoutScripts =
    "name__notContains=db&owner__isSet=false&memory__gte=8+GiB&tags=ex-gpu&tags__isAny__1=ex-nvme";

  /**
   * The machines with their regions as a choice whose options are the
   * server's: the schema lists none, so the facet lists them.
   */
  const regionCollection = createCollection({
    identify: (machine: Machine) => machine.id,
    fields: [
      {
        field: "status",
        kind: "choices",
        label: "Status",
        options: ["running", "failed", "pending"],
      },
      { field: "region", kind: "choices", label: "Region" },
    ],
  });

  const regionColumns = createColumns({
    collection: regionCollection,
    columns: [{ field: "status" }, { field: "region" }],
  });

  const overRegions = () =>
    createDataViewsProvider({
      collection: regionCollection,
      source: createArraySource({
        rows: storyMachines,
        collection: regionCollection,
      }),
      facets: ["status", "region"],
    });

  const playDefault: Play = async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Filters" })).toBeVisible();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(12));
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(null);
  };

  const playChoiceApplied: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(3));
  };

  const playBoundApplied: Play = async ({ canvas }) => {
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    await waitFor(() => expect(countRecordRows(canvas)).toBe(4));
    // Scripting is enabled here: the clear control the enhancement drives
    // shows. In memory there is nowhere to submit to, so no submit is drawn.
    await expect(
      canvas.getByRole("button", { name: "Clear Cores from" }),
    ).toBeVisible();
    // By text: a hidden button has no accessible name to query by.
    await expect(
      canvas.queryByText("Apply filters", { selector: "button" }),
    ).toBeNull();
  };

  const playScriptedWithAnAddress: Play = async ({ canvas, canvasElement }) => {
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    // Hidden, so it has no accessible name to query by.
    const submit = canvasElement.querySelector("button[type=submit]");
    await expect(submit).toHaveTextContent("Apply filters");
    await expect(submit).not.toBeVisible();
  };

  const playFurtherConjunctsApplied: Play = async ({ canvas }) => {
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    await expect(canvas.getByText("Cores from 4")).toBeVisible();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(4));
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear Cores from 4" }),
    );
    await expect(canvas.queryByText("Cores from 4")).toBeNull();
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
  };

  const playInvalidEditKeepsTheRestriction: Play = async ({ canvas }) => {
    const bound = canvas.getByLabelText<HTMLInputElement>("Cores from");
    await expect(bound).toHaveValue(16);
    await userEvent.clear(bound);
    await userEvent.type(bound, "0");
    await expect(bound).toHaveAttribute("aria-invalid", "true");
    await expect(bound).toHaveAccessibleDescription(
      /The previous restriction still applies\.$/,
    );
    await expect(bound.validity.rangeUnderflow).toBe(true);
    await waitFor(() => expect(countRecordRows(canvas)).toBe(4));
  };

  const playUndeclaredField: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeVisible();
    await expect(canvas.queryByLabelText("Cores from")).toBeNull();
  };

  const playCountsBesideOptions: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("checkbox", { name: "failed" }),
      ).toHaveAccessibleDescription("3"),
    );
    await expect(
      canvas.getByLabelText("Cores from"),
    ).toHaveAccessibleDescription(/^Lowest: \d+$/);
    await expect(canvas.getByLabelText("Cores to")).toHaveAccessibleDescription(
      /^Highest: \d+$/,
    );
  };

  const playNoneOfApplied: Play = async ({ canvas }) => {
    const excluded = canvas.getByRole("group", { name: "Status is none of" });
    await expect(
      within(excluded).getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(9));
    await expect(
      within(excluded).getByRole("button", {
        name: "Match any of these instead",
      }),
    ).toBeVisible();
  };

  const playPrimaryFilters: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeVisible();
    await expect(canvas.getByLabelText("Cores from")).toBeVisible();
    const host = canvas.getByLabelText("Host contains");
    await expect(host).not.toBeVisible();
    await userEvent.click(canvas.getByText("More filters"));
    await waitFor(() => expect(host).toBeVisible());
  };

  const playNewOperators: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).toHaveValue("db");
    await expect(
      canvas
        .getAllByRole("combobox", { name: "How Host matches" })
        .map((select) => (select as HTMLSelectElement).value),
    ).toEqual(["notContains", "endsWith"]);
    await expect(
      canvas.getByRole("textbox", { name: "Memory from (MiB)" }),
    ).toHaveValue("8192");
    await expect(canvas.getByText("Tags is any of ex-nvme")).toBeVisible();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
    await expect(
      canvas.getByRole("cell", { name: "cache-01.example.com" }),
    ).toBeVisible();
    const owner = within(canvas.getByRole("group", { name: "Owner" }));
    await userEvent.click(owner.getByRole("radio", { name: "Has no value" }));
    // Its one machine has an owner, so none is left.
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "cache-01.example.com" }),
      ).toBeNull(),
    );
    await userEvent.click(owner.getByRole("radio", { name: "Any" }));
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
    const memory = canvas.getByRole("textbox", { name: "Memory from (MiB)" });
    await userEvent.clear(memory);
    await userEvent.type(memory, "16 GiB");
    // 16 GiB is 16384 MiB, more than its 8192.
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "cache-01.example.com" }),
      ).toBeNull(),
    );
    await userEvent.clear(memory);
    await userEvent.type(memory, "8 GiB");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  };

  const playPresenceOutsideThePrimaryFilters: Play = async ({ canvas }) => {
    const owner = canvas.getByRole("group", { name: "Owner" });
    await expect(
      within(owner).getByRole("radio", { name: "Has a value" }),
    ).toBeChecked();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(3));
  };

  const playNoJavaScriptMemoryFilters: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).toHaveValue("db");
    await expect(
      canvas.queryByRole("combobox", { name: "How Host matches" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("radio", { name: "Has no value" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("textbox", { name: "Memory from (MiB)" }),
    ).toHaveValue("8192");
    await expect(canvas.getByText("Tags is any of ex-nvme")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: /^Clear/ })).toBeNull();
    for (const clear of canvas
      .getAllByRole("button", { hidden: true })
      .filter((button) => button.textContent?.startsWith("Clear"))) {
      await expect(clear).not.toBeVisible();
    }
    await expect(
      canvas.queryByRole("button", { name: "Apply filters" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).not.toHaveAttribute("name");
  };

  const playNoJavaScriptHrefFilters: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).toHaveAttribute("name", "name__notContains");
    await expect(canvas.getByRole("link", { name: /^Clear/ })).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Apply filters" }),
    ).toBeVisible();
  };

  const playServerOptionsKept: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("checkbox", { name: "us-east-2" }),
      ).toHaveAccessibleDescription("4"),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: "failed" }));
    await waitFor(() => expect(countRecordRows(canvas)).toBe(3));
    await expect(
      canvas.getByRole("checkbox", { name: "us-east-2" }),
    ).toBeInTheDocument();
  };

  const playMoreFiltersPinned: Play = async ({ canvas }) => {
    await userEvent.click(canvas.getByText("More filters"));
    await userEvent.type(canvas.getByLabelText("Host contains"), "alder");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
    await expect(
      canvas.getByLabelText("Host contains").closest("details"),
    ).not.toBeNull();
    await userEvent.click(canvas.getByText("More filters"));
    await waitFor(() =>
      expect(
        canvas.getByLabelText("Host contains").closest("details"),
      ).toBeNull(),
    );
  };
</script>

<!-- One control per filterable field in the collection's schema: a checkbox per status, and a from and a to bound for cores. Nothing is applied, so every machine shows. -->
<Story name="Default" play={playDefault} parameters={showConsumerCode({ parts, columns, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over()} columns={machineColumns} />{/snippet}
</Story>

<!-- The provider started on a query of only failed machines, and the checkbox shows it. The checkbox is the applied query, not a draft of it: there is no second query to apply or keep in step. -->
<Story name="Choice applied" exportName="ChoiceApplied" play={playChoiceApplied} parameters={showConsumerCode({ parts, columns, query: onlyFailed, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ query: onlyFailed })} columns={machineColumns} />{/snippet}
</Story>

<!-- A bound applied: machines with at least sixteen cores. -->
<Story name="Bound applied" exportName="BoundApplied" play={playBoundApplied} parameters={showConsumerCode({ parts, columns, query: atLeastSixteenCores, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ query: atLeastSixteenCores })} columns={machineColumns} />{/snippet}
</Story>

<!-- Scripted, at an address: the GET form's Apply filters is drawn and hidden, since every edit applies as it is made. -->
<Story name="Scripted, with an address" exportName="ScriptedWithAnAddress" play={playScriptedWithAnAddress} parameters={showConsumerCode({ parts, columns, core: ["createWindowNavigation"], imports: 'import { platform } from "./router.js";', navigation: "createWindowNavigation({ platform })", declarations: `
// The page was opened at /machines?${atLeastSixteenCores}.`, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ navigation: standAt(`https://example.test/machines?${atLeastSixteenCores}`) })} columns={machineColumns} />{/snippet}
</Story>

<!-- The link holds two lower bounds on cores, and both restrict, so a machine must meet each. The bound's input edits one; the other is shown read-only after it, with a Clear that removes it alone. Without scripts, the Clear is a real link and a hidden input carries the restriction through the form. -->
<Story name="Further conjuncts applied" exportName="FurtherConjunctsApplied" play={playFurtherConjunctsApplied} parameters={showConsumerCode({ parts, columns, query: twoLowerBounds, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ query: twoLowerBounds })} columns={machineColumns} />{/snippet}
</Story>

<!-- Sixteen cores was applied, then the bound was edited below the schema's minimum of one. The edit is refused by the schema, and, being a native number input carrying that minimum, by the browser too. The sixteen-core restriction stays in force, and the message beside the input says so: the value on screen is not what is filtering the rows. -->
<Story name="Invalid edit keeps the restriction" exportName="InvalidEditKeepsTheRestriction" play={playInvalidEditKeepsTheRestriction} parameters={showConsumerCode({ parts, columns, query: atLeastSixteenCores, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ query: atLeastSixteenCores })} columns={machineColumns} />{/snippet}
</Story>

<!-- This source declares no filter on cores, so the filters offer none, though the collection has the field. A control for a restriction the source would refuse would be a control that does nothing. -->
<Story name="Undeclared field" exportName="UndeclaredField" play={playUndeclaredField} parameters={showConsumerCode({ parts, columns, imports: 'import { withoutCores } from "./withoutCores.js";', files: withoutCoresCode, source: "withoutCores(\n    createArraySource({ rows: machines, collection: machineCollection }),\n  )", markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ source: createSourceWithoutCores })} columns={machineColumns} />{/snippet}
</Story>

<!-- The provider asks its source for the status and cores facets, which the source computes over every machine the query matches. Each count describes its checkbox, and each end of the range its bound. -->
<Story name="Counts beside options" exportName="CountsBesideOptions" play={playCountsBesideOptions} parameters={showConsumerCode({ parts, columns, facets, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ facets })} columns={machineColumns} />{/snippet}
</Story>

<!-- The provider started on every machine that is not failed, shown as the none-of set. It moves back to any-of in one step. -->
<Story name="None of applied" exportName="NoneOfApplied" play={playNoneOfApplied} parameters={showConsumerCode({ parts, columns, query: noneFailed, facets, markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ query: noneFailed, facets })} columns={machineColumns} />{/snippet}
</Story>

<!-- The status is marked primary, so its control shows by default and the other fields wait under "More filters". Cores carries a restriction, at least sixteen, so its control shows beside the status rather than hiding what filters the rows. -->
<Story name="Primary filters" exportName="PrimaryFilters" args={{ primary: ["status"] }} play={playPrimaryFilters} parameters={showConsumerCode({ parts, columns, query: atLeastSixteenCores, markup: primaryMarkup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over({ query: atLeastSixteenCores })} columns={machineColumns} />{/snippet}
</Story>

<!-- The operators beyond containing and starting with. A text field matches by the operator chosen beside its input: here, hosts that do not contain `db` and end with `.com`, each with a control of its own. Memory is measured in MiB and typed in MiB or GiB, so `8 GiB` and `8192` are one bound. Tags are a list, so two any-of restrictions ask for both. Presence is filtered either way: Has a value, or Has no value. -->
<Story name="New operators" exportName="NewOperators" play={playNewOperators} parameters={showConsumerCode({ ...spareCode, parts, columns: spareColumnsCode, query: newOperators, markup: spellSpareMarkup("<DataViewsFilters />") })}>
  {#snippet template(args)}<FilteredRecords {...args} create={overSpares({ query: newOperators })} columns={spareColumns} tableLabel="Spare machines" />{/snippet}
</Story>

<!-- The host is marked primary, so the owner's control shows only because the link restricts it. Arrow keys choose each radio they reach, so moving onto Any removes the restriction; the control stays where it stands while focus is inside it, and moves under More filters once focus leaves. -->
<Story name="Presence outside the primary filters" exportName="PresenceOutsideThePrimaryFilters" args={{ primary: ["name"] }} play={playPresenceOutsideThePrimaryFilters} parameters={showConsumerCode({ ...spareCode, parts, columns: spareColumnsCode, query: "owner__isSet=true", markup: spellSpareMarkup(`<DataViewsFilters primary={["name"]} />`) })}>
  {#snippet template(args)}<FilteredRecords {...args} create={overSpares({ query: "owner__isSet=true" })} columns={spareColumns} tableLabel="Spare machines" />{/snippet}
</Story>

<!-- Before any script runs, in memory: what a server sends of the new controls, with nothing run after it. Each shows the state the provider started on: the text the host must not contain, Has no value chosen, the bound read in MiB, and the second tag read-only after the set. None offers what needs a script: there is no select of how text matches and no Clear button. With no address to lead to, the form has no method, no names and no Apply filters, and the further tag has no Clear link. The page is shown as one with scripting disabled shows it. -->
<Story name="No JavaScript, memory" exportName="NoJavaScriptMemoryFilters" play={playNoJavaScriptMemoryFilters} parameters={showConsumerCode({ ...spareCode, parts, query: newOperatorsWithoutScripts, markup: filtersAloneMarkup })}>
  {#snippet template(args)}<ServerDrawing page={SpareFilters} props={{ ...args, create: overSpares({ query: newOperatorsWithoutScripts }) }} />{/snippet}
</Story>

<!-- Before any script runs, at an address: the same controls in a GET form. Each is named for its parameter, the further tag's Clear is a link, and Apply filters submits the form. -->
<Story name="No JavaScript, with an address" exportName="NoJavaScriptHrefFilters" play={playNoJavaScriptHrefFilters} parameters={showConsumerCode({ ...spareCode, parts, request: `/machines?${newOperatorsWithoutScripts}`, markup: filtersAloneMarkup })}>
  {#snippet template(args)}<ServerDrawing page={SpareFilters} props={{ ...args, create: overSpares({ href: `https://example.test/machines?${newOperatorsWithoutScripts}` }) }} />{/snippet}
</Story>

<!-- Regions are a choice the schema lists no options for, so the region facet lists them. Choosing the failed machines leaves no failed machine in us-east-2, and the facet drops it; the filter keeps listing it, so it can still be chosen. -->
<Story name="Server Options Kept" exportName="ServerOptionsKept" play={playServerOptionsKept} parameters={showConsumerCode({ parts, collection: regionCollectionCode, columns: 'export const columns = createColumns({\n  collection: machineCollection,\n  columns: [{ field: "status" }, { field: "region" }],\n});', source: "createArraySource({ rows: machines, collection: machineCollection })", facets: ["status", "region"], markup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={overRegions} columns={regionColumns} />{/snippet}
</Story>

<!-- While the disclosure is open, a field restricted inside it stays inside, where the reader is typing; once it closes, the restricted field shows beside the primary ones. -->
<Story name="More Filters Pinned" exportName="MoreFiltersPinned" args={{ primary: ["status"] }} play={playMoreFiltersPinned} parameters={showConsumerCode({ parts, columns, markup: primaryMarkup })}>
  {#snippet template(args)}<FilteredRecords {...args} create={over()} columns={machineColumns} />{/snippet}
</Story>
