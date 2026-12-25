<script lang="ts" module>
  import type { ViewDraft } from "@canonical/dataviews-core";
  import type { IndexedDBFactory } from "@canonical/dataviews-core/indexeddb";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import SavedMachines from "../../../storybook/views/SavedMachines.svelte";
  import DataViewsSavedViews from "./DataViewsSavedViews.svelte";
  import type { DataViewsSavedViewsProps } from "./types.js";

  /** The part's props, and the words the story's root speaks. */
  type StoryArgs = DataViewsSavedViewsProps & StoryWords;

  /**
   * The saved views read the enclosing root, whose provider was given a
   * store: a select of the views kept, and the commands over the open one.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/SavedViews",
    tags: ["experimental"],
    component: DataViewsSavedViews as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;
  type Canvas = Parameters<Play>[0]["canvas"];

  const columnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true, hideable: false },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

  const markup = `<DataViews {provider}>
  <DataViewsSavedViews />
  <DataViewsFilters />
  <DataViewsTable id="machines" {provider} {columns} label="Machines" />
  <DataViewsPagination sizes={[5, 10, 25]} />
</DataViews>`;

  /** The store's scope as every story's consumer code declares it. */
  const parameters = showConsumerCode({
    parts: ["DataViews", "createColumns"],
    columns: columnsCode,
    query: "page=1&size=5",
    store: true,
    markup,
  });

  const failedMachines: ViewDraft = {
    id: "failed-machines",
    name: "Failed machines",
    query: "status=failed",
    presentation: {},
  };

  /** A view saved with its own arrangement: a width, an order and a hidden column. */
  const wideHosts: ViewDraft = {
    id: "wide-hosts",
    name: "Wide hosts",
    query: "",
    presentation: {
      "table.machines.width.name": 320,
      "table.machines.order": ["owner", "name", "status", "cores"],
      "table.machines.hidden": ["cores"],
    },
  };

  /** Storage the browser refuses, as a private window or a site setting can. */
  const refusedStorage: IndexedDBFactory = {
    open() {
      throw new DOMException(
        "the browser refused storage for this site",
        "SecurityError",
      );
    },
  };

  const getViews = (canvas: Canvas) =>
    within(canvas.getByRole("group", { name: "Saved views" }));

  /** The saved views' command status. */
  const queryOutcome = (canvas: Canvas): HTMLElement | null =>
    canvas
      .getByRole("group", { name: "Saved views" })
      .querySelector('.status[role="status"]');

  /** The pagination bar's summary. */
  const getSummary = (canvas: Canvas): HTMLElement =>
    within(canvas.getByRole("navigation", { name: "Pagination" })).getByRole(
      "status",
    );

  /** Open a view by name, once the store has listed it. */
  const open = async (canvas: Canvas, name: string): Promise<void> => {
    const select = await getViews(canvas).findByRole("combobox", {
      name: "View",
    });
    await within(select).findByRole("option", { name });
    await userEvent.selectOptions(select, name);
    await waitFor(() =>
      expect(queryOutcome(canvas)).toHaveTextContent(`Opened "${name}".`),
    );
  };

  const playSavedViews: Play = async ({ canvas }) => {
    await open(canvas, "Failed machines");
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
  };

  const playSaveAsANewView: Play = async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "running" }));
    await waitFor(() =>
      expect(
        getViews(canvas).getByRole("button", { name: "Save as…" }),
      ).toBeEnabled(),
    );
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Save as…" }),
    );
    const name = getViews(canvas).getByRole("textbox", { name: "Name" });
    await userEvent.type(name, "failed machines{Enter}");
    await waitFor(() =>
      expect(name).toHaveAccessibleDescription(
        'A view named "Failed machines" already exists.',
      ),
    );
    await expect(name).toBeInvalid();
    await expect(name).toHaveProperty(
      "validationMessage",
      'A view named "Failed machines" already exists.',
    );
  };

  const playAConflictBetweenTabs: Play = async ({ canvas }) => {
    await open(canvas, "Failed machines");
    const change = canvas.getByRole("button", {
      name: "Change it in another tab",
    });
    await userEvent.click(change);
    await waitFor(() => expect(change).toHaveAttribute("aria-busy", "false"));
    await userEvent.click(canvas.getByRole("checkbox", { name: "running" }));
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Save" }),
    );
    await waitFor(() =>
      expect(queryOutcome(canvas)).toHaveTextContent(
        'Not saved: "Failed machines" was changed elsewhere.',
      ),
    );
    await expect(
      getViews(canvas).getByRole("button", { name: "Overwrite" }),
    ).toBeEnabled();
    await expect(
      getViews(canvas).getByRole("button", { name: "Discard changes" }),
    ).toBeEnabled();
  };

  const playDeletingAView: Play = async ({ canvas }) => {
    await open(canvas, "Failed machines");
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Delete…" }),
    );
    const confirm = getViews(canvas).getByRole("dialog", {
      name: 'Delete "Failed machines"? This cannot be undone.',
    });
    await expect(
      within(confirm).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
  };

  const playAViewsArrangement: Play = async ({ canvas }) => {
    await open(canvas, "Wide hosts");
    await waitFor(() =>
      expect(
        Math.round(
          canvas
            .getByRole("columnheader", { name: /Host/ })
            .getBoundingClientRect().width,
        ),
      ).toBe(320),
    );
    const headers = canvas.getAllByRole("columnheader");
    await expect(headers).toHaveLength(3);
    for (const [index, header] of ["Owner", "Host", "Status"].entries()) {
      await expect(headers.at(index)).toHaveAccessibleName(header);
    }
  };

  const playStorageUnavailable: Play = async ({ canvas }) => {
    await getViews(canvas).findByText(
      "Saved views are unavailable: view storage is unavailable: the browser refused storage for this site.",
    );
    await expect(
      getViews(canvas).getByRole("button", { name: "Try again" }),
    ).toBeEnabled();
    await expect(
      getViews(canvas).getByRole("combobox", { name: "View" }),
    ).toBeDisabled();
  };

  const playWithTheQueryInTheUrl: Play = async ({ canvas }) => {
    await open(canvas, "Failed machines");
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        "/machines?view=failed-machines&status=failed&page=1&size=5",
      ),
    );
  };
</script>

<!-- Choosing a view applies its query: the filters, the table and the pagination bar all follow it. -->
<Story name="Saved views" exportName="SavedViews" play={playSavedViews} {parameters}>
  {#snippet template(args)}<SavedMachines {...args} seed={[failedMachines]} />{/snippet}
</Story>

<!-- A name another view already has is refused beside the input, before anything is written. A name that is free saves the live query under it and opens the new view. -->
<Story name="Save as a new view" exportName="SaveAsANewView" play={playSaveAsANewView} {parameters}>
  {#snippet template(args)}<SavedMachines {...args} seed={[failedMachines]} />{/snippet}
</Story>

<!-- Two tabs editing one view: the other tab saved the view first, so saving here conflicts rather than overwriting it. The stored view is now the open one: Overwrite saves this tab's query over it, and Discard changes applies the stored query. -->
<Story name="A conflict between tabs" exportName="AConflictBetweenTabs" play={playAConflictBetweenTabs} {parameters}>
  {#snippet template(args)}<SavedMachines {...args} seed={[failedMachines]} changed={failedMachines} />{/snippet}
</Story>

<!-- Deleting a view asks first, naming it, with the focus on Cancel so a stray Enter deletes nothing. Once deleted, the view goes and its query stays. -->
<Story name="Deleting a view" exportName="DeletingAView" play={playDeletingAView} {parameters}>
  {#snippet template(args)}<SavedMachines {...args} seed={[failedMachines]} />{/snippet}
</Story>

<!-- This view was saved with the Host column 320 pixels wide, the Owner column first and the Cores column hidden, so opening it sets that arrangement over the one the columns declare. -->
<Story name="A view's arrangement" exportName="AViewsArrangement" play={playAViewsArrangement} {parameters}>
  {#snippet template(args)}<SavedMachines {...args} seed={[wideHosts]} />{/snippet}
</Story>

<!-- Storage the browser refuses: the control says views are unavailable and why, with a way to try again. The query, the filters and the table work as before; nothing is kept in memory and passed off as saved. -->
<Story name="Storage unavailable" exportName="StorageUnavailable" play={playStorageUnavailable} {parameters}>
  {#snippet template(args)}<SavedMachines {...args} indexedDB={refusedStorage} />{/snippet}
</Story>

<!-- Opening a view applies its query, and the provider writes that query to its location like any other edit. The query travels in the link; the view itself stays in this browser. -->
<Story name="With the query in the URL" exportName="WithTheQueryInTheUrl" play={playWithTheQueryInTheUrl} parameters={showConsumerCode({ parts: ["DataViews", "createColumns"], core: ["createWindowNavigation"], imports: 'import { platform } from "./router.js";', columns: columnsCode, navigation: "createWindowNavigation({ platform })", query: "page=1&size=5", store: true, markup })}>
  {#snippet template(args)}<SavedMachines {...args} seed={[failedMachines]} located />{/snippet}
</Story>
