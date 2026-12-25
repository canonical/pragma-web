<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import BarInstances from "../../../storybook/bar/BarInstances.svelte";
  import BarMachines from "../../../storybook/bar/BarMachines.svelte";
  import {
    instancesCode,
    outsideChangeCode,
    presetsCode,
    refusedLinkCode,
  } from "../../../storybook/bar/barCode.js";
  import countRows from "../../../storybook/bar/countRows.js";
  import followInFrame from "../../../storybook/bar/followInFrame.js";
  import readFrameQuery from "../../../storybook/bar/readFrameQuery.js";
  import ServedBar from "../../../storybook/bar/ServedBar.svelte";
  import showBarCode from "../../../storybook/bar/showBarCode.js";
  import type { BarStoryArgs } from "../../../storybook/bar/types.js";
  import { withAppScope } from "../../../storybook/decorators.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import DataViewsQueryBar from "./DataViewsQueryBar.svelte";

  /**
   * The query bar reads the enclosing root: the search and the filters as one
   * line of editable clauses. Focus the field to see the fields; type to
   * narrow them, and Enter or a press to start a clause.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/QueryBar",
    tags: ["experimental"],
    component: DataViewsQueryBar as Component<BarStoryArgs>,
    decorators: [withAppScope],
    // The suggestions are a popover in the top layer, which escapes every
    // container, so each docs preview gets its own iframe.
    parameters: {
      docs: { story: { inline: false, iframeHeight: "560px" } },
    },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  /** The bar's own entry, where the bar is wide enough to filter. */
  const findEntry = (canvasElement: HTMLElement): HTMLElement =>
    within(canvasElement).getByRole("combobox", { name: "Filter machines" });

  /** The entry of a bar of any width: a narrow one's searches, and says so. */
  const findEntryAtAnyWidth = (canvasElement: HTMLElement): HTMLElement =>
    within(canvasElement).getByRole("combobox", {
      name: /^(Filter|Search) machines$/,
    });

  const eachFieldKind =
    "status=deployed&tags=ex-gpu&memory__gte=65536&owner__isSet=true&hostname__contains=node-1&deployed__lte=2026-06-30";
  const overflowing =
    "status=deployed&tags=ex-gpu&tags__isAny__1=ex-nvme&memory__gte=8192&memory__lte=65536&owner__isSet=true&hostname__contains=node&deployed__gte=2026-01-01";

  const presets: NonNullable<BarStoryArgs["presets"]> = {
    deployed: [
      {
        label: "Deployed this year",
        resolve: () => ({
          operator: "gte",
          operands: [`${new Date().getFullYear()}-01-01`],
        }),
      },
    ],
    status: [
      {
        label: "Not deployed",
        resolve: () => ({ operator: "isNone", operands: ["deployed"] }),
      },
    ],
  };

  const playDefault: Play = async ({ canvasElement }) => {
    await waitFor(() => expect(countRows(canvasElement)).toBe(50));
    await expect(findEntryAtAnyWidth(canvasElement)).toHaveValue("");
  };

  const playSuggestionsOpen: Play = async ({ canvasElement }) => {
    await userEvent.click(findEntryAtAnyWidth(canvasElement));
    await expect(findEntry(canvasElement)).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  };

  const playBuildAChip: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(countRows(canvasElement)).toBe(50));
    await userEvent.click(findEntryAtAnyWidth(canvasElement));
    await userEvent.keyboard("sta{ArrowDown}{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("combobox", { name: "Operator for status" }),
      ).toHaveFocus(),
    );
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("combobox", { name: "Value for status" }),
      ).toHaveFocus(),
    );
    await userEvent.keyboard("dep{Enter}{Enter}");
    await waitFor(() => expect(findEntry(canvasElement)).toHaveFocus());
    await expect(
      canvas.getByRole("group", { name: "status is deployed" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(countRows(canvasElement)).toBe(12));
  };

  const playEachFieldKind: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("group", { name: /^memory at least 64.GiB$/ }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("group", { name: "owner has a value" }),
    ).toBeInTheDocument();
  };

  const playSeveralValues: Play = async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("group", {
        name: "status is any of allocated, deployed, ready",
      }),
    ).toBeInTheDocument();
  };

  const playSameFieldAnd: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("group", { name: "tags is ex-gpu" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("group", { name: "tags is ex-nvme" }),
    ).toBeInTheDocument();
  };

  const playOutsideChange: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed" }),
    );
    const value = await canvas.findByRole("combobox", {
      name: "Value for status",
    });
    await waitFor(() => expect(value).toHaveFocus());
    await userEvent.keyboard("rea");
    await userEvent.click(
      canvas.getByRole("button", { name: "Show only machines tagged ex-ssd" }),
    );
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "tags is ex-ssd" }),
      ).toBeInTheDocument(),
    );
    await expect(value).toHaveFocus();
    await expect(value).toHaveValue("rea");
  };

  const playStatusAlias: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("group", { name: "status is Running" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(countRows(canvasElement)).toBe(3));
    await expect(canvas.getAllByText("Starting")).toHaveLength(2);
  };

  const playRange: Play = async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("group", {
        name: "memory at least 8\u00a0GiB and at most 64\u00a0GiB",
      }),
    ).toBeInTheDocument();
  };

  const playContradiction: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(
        "The memory filters cannot all hold, so nothing matches.",
      ),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Merge the memory filters" }),
    ).toBeVisible();
  };

  const playInvalidInput: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^64.GiB$/ }));
    const value = canvas.getByRole("combobox", { name: "Value for memory" });
    await userEvent.clear(value);
    await userEvent.type(value, "16 GX{Enter}");
    await expect(value).toHaveAttribute("aria-invalid", "true");
    await expect(
      canvas.getByText(/The previous restriction still applies\./),
    ).toBeVisible();
  };

  const playRefusedLink: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Clear status" }),
    ).toHaveAccessibleDescription(/^status: /);
    // The reason shows below the field too.
    const line = canvasElement.querySelector<HTMLElement>(
      ".ds.data-views-query-bar-message-line",
    );
    await expect(line).toHaveTextContent(/^status: .*melted/);
    await expect(line).toBeVisible();
  };

  const playPresets: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(findEntryAtAnyWidth(canvasElement));
    await userEvent.type(findEntry(canvasElement), "deployed{Enter}");
    const operator = canvas.getByRole("combobox", {
      name: "Operator for deployed",
    });
    await userEvent.type(operator, ">=");
    const value = canvas.getByRole("combobox", { name: "Value for deployed" });
    await waitFor(() => expect(value).toHaveFocus());
    // The field's preset comes first among its values.
    await waitFor(() =>
      expect(
        within(document.body).getAllByRole("option").at(0),
      ).toHaveTextContent("Deployed this year"),
    );
  };

  const playNoJavaScriptHref: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector("search > form")).toHaveAttribute(
      "method",
      "get",
    );
    await expect(
      canvas.getByRole("link", { name: "Remove status is deployed" }),
    ).toBeVisible();
  };

  const playNoJavaScriptMemory: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector("search")).toBeNull();
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
  };
</script>

<!-- The bar at rest over sixty machines. Focus the field to see the fields; type to narrow them, and Enter or a press to start a clause. -->
<Story name="Default" play={playDefault} parameters={showBarCode()}>
  {#snippet template(args)}<BarMachines {...args} />{/snippet}
</Story>

<!-- Focusing the field lists the fields any operator is offered on. -->
<Story name="Suggestions open" exportName="SuggestionsOpen" play={playSuggestionsOpen} parameters={showBarCode({ query: "status=deployed" })}>
  {#snippet template(args)}<BarMachines {...args} query="status=deployed" />{/snippet}
</Story>

<!-- A chip built by keys: a field typed and chosen, its operator, then a value and Enter again. The rows narrow, and focus is back in the entry. -->
<Story name="Build a chip" exportName="BuildAChip" play={playBuildAChip} parameters={showBarCode()}>
  {#snippet template(args)}<BarMachines {...args} />{/snippet}
</Story>

<!-- A chip on a choice, a list of tags, a number in its display unit, presence, text and a date. -->
<Story name="Each field kind" exportName="EachFieldKind" play={playEachFieldKind} parameters={showBarCode({ query: eachFieldKind })}>
  {#snippet template(args)}<BarMachines {...args} query={eachFieldKind} />{/snippet}
</Story>

<!-- One chip holding any of three statuses, in canonical order. -->
<Story name="Several values" exportName="SeveralValues" play={playSeveralValues} parameters={showBarCode({ query: "status=deployed&status=ready&status=allocated" })}>
  {#snippet template(args)}<BarMachines {...args} query="status=deployed&status=ready&status=allocated" />{/snippet}
</Story>

<!-- Two chips on tags, so a machine holds both, beside one chip holding either. -->
<Story name="Two clauses on one field" exportName="SameFieldAnd" play={playSameFieldAnd} parameters={showBarCode({ query: "tags=ex-gpu&tags__isAny__1=ex-nvme&status=deployed&status=ready" })}>
  {#snippet template(args)}<BarMachines {...args} query="tags=ex-gpu&tags__isAny__1=ex-nvme&status=deployed&status=ready" />{/snippet}
</Story>

<!-- A change from outside the bar, such as another control, while a chip is being edited: the edit keeps its entry, its text and focus. -->
<Story name="Outside change" exportName="OutsideChange" play={playOutsideChange} parameters={showBarCode({ query: "status=deployed", above: outsideChangeCode })}>
  {#snippet template(args)}<BarMachines {...args} query="status=deployed" withOutsideChange />{/snippet}
</Story>

<!-- Seven chips in a field just wider than the narrow form hold one line while it is not focused, with the count of those hidden; focusing it wraps them. -->
<Story name="Overflow" parameters={showBarCode({ inlineSize: "38rem", query: overflowing })}>
  {#snippet template(args)}<BarMachines {...args} inlineSize="38rem" query={overflowing} />{/snippet}
</Story>

<!-- The chip says what was asked, "status is Running", and the rows say what they are: a starting instance counts as running, so it stays in the result with its own phase beside it. -->
<Story name="Status alias" exportName="StatusAlias" play={playStatusAlias} parameters={{ consumerCode: instancesCode }}>
  {#snippet template(args)}<BarInstances {...args} />{/snippet}
</Story>

<!-- With the query in the address: each clause added or cleared is a step of history, so Back after the clear control brings the clauses back. -->
<Story name="With history" exportName="WithHistory" parameters={showBarCode({ query: "status=deployed&status=ready", core: ["createWindowNavigation"], navigation: "createWindowNavigation()" })}>
  {#snippet template(args)}<BarMachines {...args} query="status=deployed&status=ready" withHistory />{/snippet}
</Story>

<!-- A field's lower and upper bound as one chip. Each bound edits its own value; removing the chip removes both in one step, which one Back brings back. -->
<Story name="Range" play={playRange} parameters={showBarCode({ query: "memory__gte=8192&memory__lte=65536", core: ["createWindowNavigation"], navigation: "createWindowNavigation()" })}>
  {#snippet template(args)}<BarMachines {...args} query="memory__gte=8192&memory__lte=65536" withHistory />{/snippet}
</Story>

<!-- A lower bound above the upper. The line below the field warns that nothing matches, and Merge swaps the bounds into one range. -->
<Story name="Contradiction" play={playContradiction} parameters={showBarCode({ query: "memory__gte=131072&memory__lte=65536" })}>
  {#snippet template(args)}<BarMachines {...args} query="memory__gte=131072&memory__lte=65536" />{/snippet}
</Story>

<!-- A number typed in a unit the field lacks. The entry is marked, and the line below the field says why, and that what applied still does. -->
<Story name="Invalid input" exportName="InvalidInput" play={playInvalidInput} parameters={showBarCode({ query: "memory__gte=65536" })}>
  {#snippet template(args)}<BarMachines {...args} query="memory__gte=65536" />{/snippet}
</Story>

<!-- The address asks for a status the machines lack. The clause shows as a refused chip, its reason described; Clear removes it. -->
<Story name="Refused link" exportName="RefusedLink" play={playRefusedLink} parameters={showBarCode({ core: ["createWindowNavigation"], navigation: "createWindowNavigation()", declarations: refusedLinkCode })}>
  {#snippet template(args)}<BarMachines {...args} params="status=melted&tags=ex-gpu" />{/snippet}
</Story>

<!-- Named values offered first among a field's values. "Deployed this year" resolves to the year's first day when it is chosen. -->
<Story name="Presets" args={{ presets }} play={playPresets} parameters={showBarCode({ parts: ["type DataViewsQueryBarProps"], declarations: presetsCode, bar: "<DataViewsQueryBar {presets} />" })}>
  {#snippet template(args)}<BarMachines {...args} />{/snippet}
</Story>

<!-- What a server sends over an address. The search is a GET form around a plain input that keeps the filters in hidden fields; each chip's remove control and the clear control are links; the filters form sits in a disclosure. The frame's `query` parameter sets the address; a followed link or a submitted form draws the page it leads to. -->
<Story name="No JavaScript, with an address" exportName="NoJavaScriptHref" play={playNoJavaScriptHref} parameters={showBarCode({ request: "/machines?status=deployed&memory__gte=8192&memory__lte=65536&q=web", withTable: false })}>
  {#snippet template(args)}<ServerDrawing page={ServedBar} props={{ ...args, href: `https://example.test/machines?${readFrameQuery("status=deployed&memory__gte=8192&memory__lte=65536&q=web")}` }} onfollow={followInFrame} />{/snippet}
</Story>

<!-- What a server sends where no address can say a query: no form, no address and no name. The controls show the query, inert, and work once scripts run. -->
<Story name="No JavaScript, memory" exportName="NoJavaScriptMemory" play={playNoJavaScriptMemory} parameters={showBarCode({ query: "status=deployed&q=web", withTable: false })}>
  {#snippet template(args)}<ServerDrawing page={ServedBar} props={args} onfollow={followInFrame} />{/snippet}
</Story>
