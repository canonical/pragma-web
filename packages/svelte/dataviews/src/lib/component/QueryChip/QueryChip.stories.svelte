<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, fn, userEvent, waitFor, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import ChipsBeforeScripts from "../../../storybook/blocks/ChipsBeforeScripts.svelte";
  import ChipToolbar from "../../../storybook/blocks/ChipToolbar.svelte";
  import { COLUMN, ROW } from "../../../storybook/blocks/constants.js";
  import DraftChip from "../../../storybook/blocks/DraftChip.svelte";
  import EditedChip from "../../../storybook/blocks/EditedChip.svelte";
  import FormattedChip from "../../../storybook/blocks/FormattedChip.svelte";
  import {
    clauseCode,
    draftCode,
    editedCode,
    formattedCode,
    inRovingContextCode,
    operatorsCode,
    removableCode,
    rightToLeftCode,
    statesCode,
    versionsCode,
    withoutScriptsCode,
  } from "../../../storybook/blocks/queryChipCode.js";
  import showBlockCode from "../../../storybook/blocks/showBlockCode.js";
  import { withRightToLeft } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import { QueryChip } from "./index.js";
  import QueryChipRoot from "./QueryChip.svelte";

  /**
   * One clause as a row of parts that are read together and changed one at a
   * time. Its host composes the parts, a segment for each settled one and at
   * most one entry, and hears which one was activated.
   */
  const { Story } = defineMeta({
    title: "components/QueryChip",
    tags: ["experimental"],
    component: QueryChipRoot,
    argTypes: {
      severity: {
        options: [undefined, "information", "warning", "error"],
        control: { type: "radio" },
      },
      unity: {
        options: ["separated", "joined"],
        control: { type: "radio" },
      },
    },
  });

  /** For a story of chips of its own, which no input reaches. */
  const ownChips = dropControls(
    "removeHref",
    "removeLabel",
    "id",
    "label",
    "severity",
    "unity",
    "disabled",
  );

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playFormatted: Play = async ({ canvasElement }) => {
    const template = await waitFor(() => {
      const element = canvasElement.querySelector(".template");
      if (!element) throw new Error("No template yet.");
      return element;
    });
    // The whole template shows inside its part, before the suffix.
    const box = template.getBoundingClientRect();
    const entry = template.parentElement?.getBoundingClientRect();
    const suffix = canvasElement
      .querySelector(".suffix")
      ?.getBoundingClientRect();
    const body = canvasElement.querySelector(".body");
    await expect(entry?.left ?? Number.NaN).toBeLessThanOrEqual(box.left);
    await expect(box.right).toBeLessThanOrEqual(suffix?.left ?? Number.NaN);
    await expect(box.right).toBeLessThanOrEqual(entry?.right ?? Number.NaN);
    // The body clips nothing.
    await expect(body?.scrollWidth).toBe(body?.clientWidth);
  };

  const playEdited: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed, ready" }),
    );
    await expect(canvas.getByRole("textbox")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("button", { name: "status" })).toHaveFocus();
  };

  const playStates: Play = async ({ canvasElement }) => {
    // Focus on a segment selects the first chip.
    const [status] = await within(canvasElement).findAllByRole("button", {
      name: "status",
    });
    await userEvent.tab();
    await expect(status).toHaveFocus();
  };

  const playInRovingContext: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The parts become buttons once the chip has mounted.
    const status = await canvas.findByRole("button", { name: "status" });
    await expect(status).toHaveAttribute("tabindex", "0");
    for (const name of [
      "is any of",
      "deployed, ready",
      "Remove status is any of deployed, ready",
      "cpu",
    ]) {
      await expect(canvas.getByRole("button", { name })).toHaveAttribute(
        "tabindex",
        "-1",
      );
    }
    await userEvent.tab();
    await expect(status).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("textbox")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(status).toHaveFocus();
  };

  const playWithoutScripts: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", {
        name: "Remove status is any of deployed, ready",
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Remove status" }),
    ).toBeDisabled();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  };
</script>

{#snippet clause()}<QueryChip.Segment>status</QueryChip.Segment><QueryChip.Segment condition="inclusion">is any of</QueryChip.Segment><QueryChip.Segment>deployed, ready</QueryChip.Segment>{/snippet}

{#snippet activeClause(field: string, operator: string, value: string, control: string)}<QueryChip.Segment data-control={control} onactivate={() => {}}>{field}</QueryChip.Segment><QueryChip.Segment condition="inclusion" onactivate={() => {}}>{operator}</QueryChip.Segment><QueryChip.Segment onactivate={() => {}}>{value}</QueryChip.Segment>{/snippet}

<!-- A clause of field, operator and value, read-only. -->
<Story name="Default" parameters={showBlockCode(clauseCode)}>
  {#snippet template({ children: _own, ...args })}<QueryChip {...args}>{@render clause()}</QueryChip>{/snippet}
</Story>

<!-- Each condition on the operator's segment, with its tone and its mark. An exclusion takes a negation tone of its own, apart from the other conditions' and from every severity. -->
<Story name="Operators" argTypes={ownChips} parameters={showBlockCode(operatorsCode)}>
  {#snippet template()}<div style={COLUMN}><QueryChip>{@render clause()}</QueryChip><QueryChip><QueryChip.Segment>status</QueryChip.Segment><QueryChip.Segment condition="exclusion">is not</QueryChip.Segment><QueryChip.Segment>failed</QueryChip.Segment></QueryChip><QueryChip><QueryChip.Segment>hostname</QueryChip.Segment><QueryChip.Segment condition="match">contains</QueryChip.Segment><QueryChip.Segment>web</QueryChip.Segment></QueryChip><QueryChip><QueryChip.Segment>cpu</QueryChip.Segment><QueryChip.Segment condition="range">between</QueryChip.Segment><QueryChip.Segment>4 and 16</QueryChip.Segment></QueryChip><QueryChip><QueryChip.Segment>owner</QueryChip.Segment><QueryChip.Segment condition="presence">is set</QueryChip.Segment></QueryChip></div>{/snippet}
</Story>

<!-- A draft chip: its field is chosen, and its entry takes the rest. -->
<Story name="Draft" argTypes={ownChips} parameters={showBlockCode(draftCode)}>
  {#snippet template()}<ChipToolbar initial="draft:entry"><DraftChip id="draft" field="status"><QueryChip.Segment onactivate={() => {}}>status</QueryChip.Segment></DraftChip></ChipToolbar>{/snippet}
</Story>

<!-- An entry with a format template, whose untyped rest shows behind and after what is typed, and a suffix. The template sizes the part, so it is never cut off. -->
<Story name="Formatted" play={playFormatted} argTypes={ownChips} parameters={showBlockCode(formattedCode)}>
  {#snippet template()}<ChipToolbar initial="formatted:entry"><FormattedChip /></ChipToolbar>{/snippet}
</Story>

<!-- An edited chip: activating its value swaps that segment for an entry, which takes focus, and Enter swaps it back. -->
<Story name="Edited" play={playEdited} argTypes={ownChips} parameters={showBlockCode(editedCode)}>
  {#snippet template()}<EditedChip />{/snippet}
</Story>

<!-- The versions of the chip: `separated`, the default, where the surface shows between the parts; `joined`, where a line does and the chip is one target; and a flat form, which is `separated` with its component tokens remapped. -->
<Story name="Versions" argTypes={ownChips} parameters={showBlockCode(versionsCode)}>
  {#snippet template()}<div style={COLUMN}><QueryChip unity="separated">{@render clause()}</QueryChip><QueryChip unity="joined">{@render clause()}</QueryChip><QueryChip style="--query-chip-radius: 0; --query-chip-segment-background: transparent">{@render clause()}</QueryChip></div>{/snippet}
</Story>

<!-- Selected, invalid, refused and disabled, in a toolbar, for each unity. -->
<Story name="States" play={playStates} argTypes={ownChips} parameters={showBlockCode(statesCode)}>
  {#snippet template()}<div style={COLUMN}>{#each ["separated", "joined"] as const as unity (unity)}<ChipToolbar initial="{unity}-selected:field"><QueryChip id="{unity}-selected" {unity} label="status is any of deployed, ready">{@render activeClause("status", "is any of", "deployed, ready", `${unity}-selected:field`)}</QueryChip><QueryChip id="{unity}-invalid" {unity} label="status is deploying"><QueryChip.Segment data-control="{unity}-invalid:field" onactivate={() => {}}>status</QueryChip.Segment><QueryChip.Segment condition="inclusion" onactivate={() => {}}>is</QueryChip.Segment><QueryChip.Segment invalid description="Invalid: no such status" onactivate={() => {}}>deploying</QueryChip.Segment></QueryChip><QueryChip id="{unity}-refused" {unity} severity="error" label="cpu is 4"><QueryChip.Segment data-control="{unity}-refused:field" description="Refused: the source cannot filter on cpu" onactivate={() => {}}>cpu</QueryChip.Segment><QueryChip.Segment onactivate={() => {}}>is</QueryChip.Segment><QueryChip.Segment onactivate={() => {}}>4</QueryChip.Segment></QueryChip><QueryChip id="{unity}-disabled" {unity} disabled label="status is any of deployed, ready"><QueryChip.Segment onactivate={() => {}}>status</QueryChip.Segment><QueryChip.Segment condition="inclusion" onactivate={() => {}}>is any of</QueryChip.Segment><QueryChip.Segment onactivate={() => {}}>deployed, ready</QueryChip.Segment></QueryChip></ChipToolbar>{/each}</div>{/snippet}
</Story>

<!-- A remove control: a button, or a link that works before scripts run. -->
<Story name="Removable" argTypes={ownChips} parameters={showBlockCode(removableCode)}>
  {#snippet template()}<div style={ROW}><QueryChip onremove={() => {}} removeLabel="Remove status is any of deployed, ready">{@render clause()}</QueryChip><QueryChip removeHref="?" removeLabel="Remove status is any of deployed, ready">{@render clause()}</QueryChip></div>{/snippet}
</Story>

<!-- The host's arrow keys move the tab stop from chip to chip: onto each chip's first segment, or onto its entry while it holds one. -->
<Story name="In roving context" exportName="InRovingContext" play={playInRovingContext} argTypes={ownChips} parameters={showBlockCode(inRovingContextCode)}>
  {#snippet template()}<ChipToolbar initial="status:field"><QueryChip id="status" label="status is any of deployed, ready" onremove={() => {}} removeLabel="Remove status is any of deployed, ready">{@render activeClause("status", "is any of", "deployed, ready", "status:field")}</QueryChip><DraftChip id="draft" field="cpu"><QueryChip.Segment onactivate={() => {}}>cpu</QueryChip.Segment></DraftChip></ChipToolbar>{/snippet}
</Story>

<!-- In a right-to-left context, the parts and the remove control mirror. -->
<Story name="Right to left" exportName="RTL" decorators={[withRightToLeft]} args={{ onremove: fn(), removeLabel: "إزالة" }} parameters={showBlockCode(rightToLeftCode)}>
  {#snippet template({ children: _own, ...args })}<QueryChip {...args}><QueryChip.Segment>الحالة</QueryChip.Segment><QueryChip.Segment condition="inclusion">هي</QueryChip.Segment><QueryChip.Segment>منشور</QueryChip.Segment></QueryChip>{/snippet}
</Story>

<!-- What a server sends before any script runs: plain-text segments, no entry, a remove link where the host gives an address, and an inert remove button where it does not. -->
<Story name="Without scripts" exportName="WithoutScripts" play={playWithoutScripts} argTypes={ownChips} parameters={showBlockCode(withoutScriptsCode)}>
  {#snippet template()}<ServerDrawing page={ChipsBeforeScripts} props={{}} />{/snippet}
</Story>
