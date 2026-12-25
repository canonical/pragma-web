<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import { TOP_ROW } from "../../../storybook/blocks/constants.js";
  import FormFilter from "../../../storybook/blocks/FormFilter.svelte";
  import {
    conditionsCode,
    densityCode,
    disabledCode,
    longListCode,
    onToggleCode,
    openedCode,
    rightToLeftCode,
    spellStatusFilter,
    withoutScriptsCode,
  } from "../../../storybook/blocks/filterButtonCode.js";
  import OpenedFilter from "../../../storybook/blocks/OpenedFilter.svelte";
  import PoolFilter from "../../../storybook/blocks/PoolFilter.svelte";
  import StatusFilter from "../../../storybook/blocks/StatusFilter.svelte";
  import showBlockCode from "../../../storybook/blocks/showBlockCode.js";
  import ToggledFilter from "../../../storybook/blocks/ToggledFilter.svelte";
  import { withRightToLeft } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import FilterButton from "./FilterButton.svelte";

  /**
   * A button that opens the controls of one filter, and shows whether that
   * filter applies and how many values it holds.
   */
  const { Story } = defineMeta({
    title: "components/FilterButton",
    tags: ["experimental"],
    component: FilterButton,
    // The panel is a popover in the top layer, which escapes every
    // container, so each docs preview gets its own iframe.
    parameters: {
      docs: { story: { inline: false, iframeHeight: "360px" } },
    },
  });

  /** For a story whose button holds its own state, which no input reaches. */
  const ownState = dropControls(
    "applied",
    "appliedLabel",
    "label",
    "condition",
    "open",
    "panelControl",
  );

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const CONDITIONS = [
    "inclusion",
    "exclusion",
    "match",
    "range",
    "presence",
  ] as const;

  const playCheckboxList: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Status" });
    await userEvent.click(trigger);
    // The panel is found through the trigger and queried with hidden
    // elements, so the play also runs where every popover is hidden.
    const panel = document.getElementById(
      trigger.getAttribute("aria-controls") ?? "",
    ) as HTMLElement;
    await userEvent.click(
      within(panel).getByRole("checkbox", {
        hidden: true,
        name: /^deployed\s?,\s?12$/,
      }),
    );
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "Status, 1 applied" }),
      ).toHaveAttribute("aria-expanded", "true"),
    );
  };

  const playLongList: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Pool" }));
    const search = await canvas.findByRole("searchbox", {
      hidden: true,
      name: "Search pools",
    });
    await userEvent.type(search, "pool-2");
    await waitFor(() =>
      expect(
        canvas.queryByRole("checkbox", { hidden: true, name: /^pool-1\b/ }),
      ).toBeNull(),
    );
    expect(
      canvas.getByRole("checkbox", { hidden: true, name: /^pool-2\b/ }),
    ).toBeInTheDocument();
  };

  const playDisabled: Play = async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", {
      name: /Status/,
    });
    await expect(trigger).toBeDisabled();
    await userEvent.click(trigger, { pointerEventsCheck: 0 });
    const panel = canvasElement.querySelector(
      ".ds.filter-button-panel",
    ) as Element;
    await expect(panel.matches(":popover-open")).toBe(false);
  };

  const playOnToggle: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Status" });
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("open"),
    );
    // A browser light-dismisses a popover only on a trusted Escape, so the
    // trigger closes it here.
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("closed"),
    );
  };

  const playPanelRef: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Open the status filter" }),
    );
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Status" })).toHaveAttribute(
        "aria-expanded",
        "true",
      ),
    );
  };

  const playWithoutScripts: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Status, 1 applied" });
    const panel = canvasElement.querySelector("[popover]");
    await expect(panel?.id).toBeTruthy();
    await expect(trigger).toHaveAttribute("popovertarget", panel?.id);
    await expect(trigger).not.toHaveAttribute("aria-expanded");
  };
</script>

<!-- Nothing applies: the tertiary face, with the chevron. -->
<Story name="Default" argTypes={ownState} parameters={showBlockCode(spellStatusFilter())}>
  {#snippet template()}<StatusFilter />{/snippet}
</Story>

<!-- While the filter applies, a badge shows the count, and the trigger's name carries the host's words: "Status, 2 applied". -->
<Story name="Applied" argTypes={ownState} parameters={showBlockCode(spellStatusFilter(["deployed", "ready"]))}>
  {#snippet template()}<StatusFilter initial={["deployed", "ready"]} />{/snippet}
</Story>

<!-- The applied clause's condition mark comes before the count, such as `≠` for an exclusion, whose words say "none of 2". -->
<Story name="Conditions" argTypes={ownState} parameters={showBlockCode(conditionsCode)}>
  {#snippet template()}<div style={TOP_ROW}>{#each CONDITIONS as condition (condition)}<StatusFilter {condition} initial={["deployed", "ready"]} />{/each}</div>{/snippet}
</Story>

<!-- The panel stays open while its checkboxes change. -->
<Story name="Checkbox list" exportName="CheckboxList" play={playCheckboxList} argTypes={ownState} parameters={showBlockCode(spellStatusFilter())}>
  {#snippet template()}<StatusFilter />{/snippet}
</Story>

<!-- A long list, with a search field the host adds to narrow it. -->
<Story name="Long list" exportName="LongList" play={playLongList} argTypes={ownState} parameters={showBlockCode(longListCode)}>
  {#snippet template()}<PoolFilter />{/snippet}
</Story>

<!-- The button's disabled face; the panel does not open. -->
<Story name="Disabled" args={{ label: "Status", disabled: true, applied: 2, appliedLabel: "2 applied", condition: "exclusion" }} argTypes={{ label: { control: "text" } }} play={playDisabled} parameters={showBlockCode(disabledCode)}>
  {#snippet template({ children: _own, ...args })}<FilterButton {...args}>Options</FilterButton>{/snippet}
</Story>

<!-- Density comes from the scope. -->
<Story name="Density" parameters={{ baseline: true, ...showBlockCode(densityCode) }} argTypes={ownState}>
  {#snippet template()}<div style={TOP_ROW}>{#each ["comfortable", "dense"] as density (density)}<div class={density}><StatusFilter initial={["ready"]} /></div>{/each}</div>{/snippet}
</Story>

<!-- In right-to-left text the mark and the count follow the label. -->
<Story name="Right to left" exportName="RightToLeft" decorators={[withRightToLeft]} argTypes={ownState} parameters={showBlockCode(rightToLeftCode)}>
  {#snippet template()}<StatusFilter condition="exclusion" initial={["deployed", "ready"]} />{/snippet}
</Story>

<!-- The same markup before any script runs, for a host that can spell addresses, drawn as the server sends it: the trigger opens the native popover, and the panel holds a GET form whose submit button commits. -->
<Story name="Without scripts" exportName="WithoutScripts" play={playWithoutScripts} argTypes={ownState} parameters={showBlockCode(withoutScriptsCode)}>
  {#snippet template()}<ServerDrawing page={FormFilter} props={{}} />{/snippet}
</Story>

<!-- `ontoggle` hears the panel open and close, however it happens. -->
<Story name="On toggle" exportName="OnToggle" play={playOnToggle} argTypes={ownState} parameters={showBlockCode(onToggleCode)}>
  {#snippet template()}<ToggledFilter />{/snippet}
</Story>

<!-- A host opens the panel from outside, by binding `open`. -->
<Story name="Panel ref" exportName="PanelRef" play={playPanelRef} argTypes={ownState} parameters={showBlockCode(openedCode)}>
  {#snippet template()}<OpenedFilter />{/snippet}
</Story>
