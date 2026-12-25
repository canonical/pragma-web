<script lang="ts" module>
  // Longer than a sitting, and one file: Storybook makes one page of the
  // stories of one file, in their order there, and a story moved to another
  // leaves the input's page. Each play is its story's own.

  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import {
    DEPLOYED,
    DEPLOYED_AND_GPU,
    FIELDS,
    MANY,
  } from "../../../storybook/blocks/constants.js";
  import {
    disabledCode,
    emptyCode,
    loadingCode,
    placeAtTheBottom,
    placeBeforeAButton,
    placeInADenseScope,
    placeInANarrowBox,
    placeOnASurface,
    spellHosted,
    suggestionsCode,
    withoutAddressesCode,
    withoutScriptsCode,
  } from "../../../storybook/blocks/queryInputCode.js";
  import showBlockCode from "../../../storybook/blocks/showBlockCode.js";
  import dropControls from "../../../storybook/dropControls.js";
  import QueryBuilder from "../../../storybook/QueryBuilder.svelte";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import TextHost from "../../../storybook/TextHost.svelte";
  import { QueryChips } from "../../group/QueryChips/index.js";
  import { QueryChip } from "../QueryChip/index.js";
  import QueryInput from "./QueryInput.svelte";

  const { Story } = defineMeta({
    title: "components/QueryInput",
    tags: ["experimental"],
    component: QueryInput,
    // Each story's host holds the field's state, which no input reaches.
    argTypes: dropControls(
      "clearHref",
      "clearLabel",
      "loading",
      "loadingLabel",
      "label",
      "description",
      "value",
      "placeholder",
      "disabled",
      "activeItem",
      "options",
      "open",
      "highlighted",
      "emptyText",
      "footer",
    ),
    // The suggestions are a popover in the top layer, which escapes every
    // container, so each docs preview gets its own iframe.
    parameters: {
      docs: { story: { inline: false, iframeHeight: "420px" } },
    },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  /** The field's own entry, by its name. */
  const findEntry = (canvasElement: HTMLElement) =>
    within(canvasElement).getByRole("combobox", { name: "Filter machines" });

  /**
   * The option with this name, in the suggestions' top-layer popover. Hidden
   * elements count, so the plays also run where every popover is hidden.
   */
  const findOption = (canvasElement: HTMLElement, name: string | RegExp) =>
    within(canvasElement).findByRole("option", { hidden: true, name });

  const playDefault: Play = async ({ canvasElement }) => {
    await userEvent.type(findEntry(canvasElement), "sta");
    await userEvent.click(await findOption(canvasElement, /^status/));
    const operator = within(canvasElement).getByRole("combobox", {
      name: "Operator for status",
    });
    await waitFor(() => expect(operator).toHaveFocus());
  };

  const playBuildAChip: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(findEntry(canvasElement), "status");
    // Enter with nothing highlighted chooses the field typed exactly.
    await userEvent.keyboard("{Enter}");
    await userEvent.click(await findOption(canvasElement, /^is any of/));
    await userEvent.click(await findOption(canvasElement, "deployed"));
    // A choice takes several values: Enter again applies them.
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is deployed" }),
      ).toBeInTheDocument(),
    );
    await waitFor(() => expect(findEntry(canvasElement)).toHaveFocus());
  };

  const playEditAChip: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "deployed" }));
    const part = await canvas.findByRole("combobox", {
      name: "Value for status",
    });
    await waitFor(() => expect(part).toHaveFocus());
    await userEvent.click(await findOption(canvasElement, "ready"));
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is ready" }),
      ).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "ready" })).toHaveFocus(),
    );
    // The list closes with the entry it served.
    const suggestions = canvasElement.querySelector(
      ".query-input-suggestions",
    ) as Element;
    await waitFor(() =>
      expect(suggestions.matches(":popover-open")).toBe(false),
    );
  };

  const playRemoveAChip: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove status is deployed" }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("group", { name: "status is deployed" }),
      ).toBeNull(),
    );
    expect(
      canvas.getByRole("group", { name: "pool is gpu" }),
    ).toBeInTheDocument();
    // The stop moves to the chip before it, the last one left.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "pool" })).toHaveAttribute(
        "tabindex",
        "0",
      ),
    );
  };

  const playRemoveAnotherChipMidEdit: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "deployed" }));
    await canvas.findByRole("combobox", { name: "Value for status" });
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove pool is gpu" }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("combobox", { name: "Value for status" }),
      ).toBeNull(),
    );
    expect(
      canvas.getByRole("group", { name: "status is deployed" }),
    ).toBeInTheDocument();
    expect(canvas.queryByRole("group", { name: "pool is gpu" })).toBeNull();
  };

  const playClear: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear filters and search" }),
    );
    await waitFor(() => expect(canvas.queryByRole("list")).toBeNull());
    await waitFor(() => expect(findEntry(canvasElement)).toHaveFocus());
  };

  const playKeyboardOnly: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const entry = findEntry(canvasElement);
    const findPoolChip = () => canvas.getByRole("button", { name: "pool" });
    await userEvent.tab();
    await waitFor(() => expect(entry).toHaveFocus());
    await userEvent.keyboard("pool");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    const operator = await canvas.findByRole("combobox", {
      name: "Operator for pool",
    });
    await waitFor(() => expect(operator).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    const value = await canvas.findByRole("combobox", {
      name: "Value for pool",
    });
    await waitFor(() => expect(value).toHaveFocus());
    // The value joins the chip, and Enter again applies it.
    await userEvent.keyboard("{ArrowDown}{Enter}{Enter}");
    await waitFor(() => expect(entry).toHaveFocus());
    expect(
      canvas.getByRole("group", { name: "pool is default" }),
    ).toBeInTheDocument();
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(findPoolChip()).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    const field = await canvas.findByRole("combobox", { name: "Field" });
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard("{Tab}{Tab}");
    const edited = await canvas.findByRole("combobox", {
      name: "Value for pool",
    });
    await waitFor(() => expect(edited).toHaveFocus());
    // A pick replaces the held value.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "pool is gpu" }),
      ).toBeInTheDocument(),
    );
    // Focus returns to the part that was edited.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "gpu" })).toHaveFocus(),
    );
    // The right arrow moves back to the entry, Backspace in it to the last
    // chip, and Delete removes that.
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(entry).toHaveFocus());
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(findPoolChip()).toHaveFocus());
    await userEvent.keyboard("{Delete}");
    await waitFor(() => expect(canvas.queryByRole("list")).toBeNull());
    await waitFor(() => expect(entry).toHaveFocus());
  };

  const playAbandonADraft: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(findEntry(canvasElement), "sta");
    await userEvent.click(await findOption(canvasElement, /^status/));
    await canvas.findByRole("combobox", { name: "Operator for status" });
    await userEvent.keyboard("{Escape}{Escape}");
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await waitFor(() => expect(findEntry(canvasElement)).toHaveFocus());
  };

  const playCancelAnEdit: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "status" }));
    await canvas.findByRole("combobox", { name: "Field" });
    await userEvent.click(await findOption(canvasElement, /^pool/));
    // The entry moves to the value, and keeps focus as it moves.
    const value = await canvas.findByRole("combobox", {
      name: "Value for pool",
    });
    await waitFor(() => expect(value).toHaveFocus());
    await userEvent.keyboard("{Escape}{Escape}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is deployed" }),
      ).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "deployed" })).toHaveFocus(),
    );
  };

  const playLeaveADraft: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const entry = findEntry(canvasElement);
    await userEvent.type(entry, "sta");
    await userEvent.click(await findOption(canvasElement, /^status/));
    await canvas.findByRole("combobox", { name: "Operator for status" });
    await userEvent.click(entry);
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await expect(await findOption(canvasElement, /^pool/)).toBeInTheDocument();
  };

  const playTabOutOfADraft: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(findEntry(canvasElement), "status");
    await userEvent.keyboard("{Enter}");
    const operator = await canvas.findByRole("combobox", {
      name: "Operator for status",
    });
    await waitFor(() => expect(operator).toHaveFocus());
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await waitFor(() => expect(findEntry(canvasElement)).toHaveFocus());
    expect(findEntry(canvasElement)).toHaveValue("status");
    expect(canvas.queryByRole("group")).toBeNull();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("combobox", { name: "Operator for status" }),
      ).toHaveFocus(),
    );
    // A typed `:` settles the operator and moves on to the value.
    await userEvent.keyboard(":");
    const value = await canvas.findByRole("combobox", {
      name: "Value for status",
    });
    await waitFor(() => expect(value).toHaveFocus());
    await userEvent.keyboard("ready{Tab}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is ready" }),
      ).toBeInTheDocument(),
    );
    await waitFor(() => expect(findEntry(canvasElement)).toHaveFocus());
  };

  const playEndEditOnBlur: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "deployed" }));
    const value = await canvas.findByRole("combobox", {
      name: "Value for status",
    });
    await waitFor(() => expect(value).toHaveFocus());
    await userEvent.keyboard("ready");
    const elsewhere = canvas.getByRole("button", { name: "Elsewhere" });
    await userEvent.click(elsewhere);
    await waitFor(() =>
      expect(
        canvas.queryByRole("combobox", { name: "Value for status" }),
      ).toBeNull(),
    );
    expect(
      canvas.getByRole("group", { name: "status is ready" }),
    ).toBeInTheDocument();
    expect(elsewhere).toHaveFocus();
  };

  const playLeaveToThePage: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const leaveToThePage = async () => {
      (document.activeElement as HTMLElement | null)?.blur();
      await userEvent.pointer({ keys: "[MouseLeft]", target: document.body });
      // The leave commits the edit or drops the draft: its field is gone.
      await waitFor(() =>
        expect(
          canvas.queryByRole("combobox", { name: /^(Value|Operator) for / }),
        ).toBeNull(),
      );
      await expect(document.body).toHaveFocus();
    };
    await userEvent.click(canvas.getByRole("button", { name: "deployed" }));
    const value = await canvas.findByRole("combobox", {
      name: "Value for status",
    });
    await waitFor(() => expect(value).toHaveFocus());
    await userEvent.keyboard("ready");
    await leaveToThePage();
    expect(
      canvas.queryByRole("combobox", { name: "Value for status" }),
    ).toBeNull();
    expect(
      canvas.getByRole("group", { name: "status is ready" }),
    ).toBeInTheDocument();
    await userEvent.click(findEntry(canvasElement));
    await userEvent.keyboard("pool{Enter}");
    await canvas.findByRole("combobox", { name: "Operator for pool" });
    await leaveToThePage();
    expect(canvas.queryByRole("group", { name: "pool" })).toBeNull();
    expect(findEntry(canvasElement)).toHaveAttribute("aria-expanded", "false");
  };

  const playSuggestions: Play = async ({ canvasElement }) => {
    await userEvent.click(findEntry(canvasElement));
    await userEvent.hover(await findOption(canvasElement, /^pool/));
    await expect(findEntry(canvasElement)).toHaveAttribute(
      "aria-activedescendant",
      expect.stringMatching(/./),
    );
  };

  /** Opens the suggestions by focusing the entry. */
  const playOpenSuggestions: Play = async ({ canvasElement }) => {
    await userEvent.click(findEntry(canvasElement));
    await expect(findEntry(canvasElement)).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  };

  const playDisabled: Play = async ({ canvasElement }) => {
    // The entry, every chip's parts and both controls are disabled.
    const controls = canvasElement.querySelectorAll<HTMLButtonElement>(
      ".field button, .field input",
    );
    await expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) await expect(control).toBeDisabled();
  };

  const playHiddenChips: Play = async ({ canvasElement }) => {
    const field = canvasElement.querySelector(".field") as HTMLElement;
    const row = field.getBoundingClientRect();
    // Only a browser lays the field out.
    if (row.width === 0) return;
    const entry = findEntry(canvasElement).getBoundingClientRect();
    await expect(entry.width).toBeGreaterThanOrEqual(24);
    await expect(entry.right).toBeLessThanOrEqual(row.right);
    await expect(canvasElement.querySelector(".hidden-count")).not.toBeNull();
  };

  const playAtTheBottom: Play = async ({ canvasElement }) => {
    const entry = findEntry(canvasElement);
    await userEvent.click(entry);
    const list = await within(canvasElement).findByRole("listbox", {
      hidden: true,
    });
    const box = list.getBoundingClientRect();
    // Only a browser lays the list out.
    if (box.height === 0) return;
    await expect(box.bottom).toBeLessThanOrEqual(
      entry.getBoundingClientRect().top,
    );
  };

  const playWithoutScripts: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const entry = canvas.getByRole("searchbox", { name: "Filter machines" });
    await expect(entry).toBeEnabled();
    await expect(entry).toHaveAttribute("name", "q");
    await expect(
      canvas.getByRole("link", { name: "Clear filters and search" }),
    ).toHaveAttribute("href", "?");
    await expect(canvas.queryByRole("toolbar")).toBeNull();
    await expect(canvas.queryByRole("listbox", { hidden: true })).toBeNull();
  };

  const playWithoutAddresses: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("searchbox", { name: "Filter machines" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Clear filters and search" }),
    ).toBeDisabled();
  };
</script>

<!-- Type a field's name and choose it: the field becomes a chip, and the chip's own entry takes its operator. -->
<Story name="Default" play={playDefault} parameters={showBlockCode(spellHosted())}>
  {#snippet template()}<QueryBuilder />{/snippet}
</Story>

<!-- Choose a field, an operator and a value, and the chip is complete. -->
<Story name="Build a chip" exportName="BuildAChip" play={playBuildAChip} parameters={showBlockCode(spellHosted())}>
  {#snippet template()}<QueryBuilder />{/snippet}
</Story>

<!-- Activate a part of a chip to edit it: the entry takes its place, a pick replaces it, and Enter applies it. -->
<Story name="Edit a chip" exportName="EditAChip" play={playEditAChip} parameters={showBlockCode(spellHosted(DEPLOYED))}>
  {#snippet template()}<QueryBuilder initial={DEPLOYED} />{/snippet}
</Story>

<!-- Remove a chip with its remove control. -->
<Story name="Remove a chip" exportName="RemoveAChip" play={playRemoveAChip} parameters={showBlockCode(spellHosted(DEPLOYED_AND_GPU))}>
  {#snippet template()}<QueryBuilder initial={DEPLOYED_AND_GPU} />{/snippet}
</Story>

<!-- Removing another chip while one is being edited ends that edit: the edited chip gets its clause back and takes the stop. -->
<Story name="Remove another chip mid-edit" exportName="RemoveAnotherChipMidEdit" play={playRemoveAnotherChipMidEdit} parameters={showBlockCode(spellHosted(DEPLOYED_AND_GPU))}>
  {#snippet template()}<QueryBuilder initial={DEPLOYED_AND_GPU} />{/snippet}
</Story>

<!-- Clear every chip and the text at once. -->
<Story name="Clear" play={playClear} parameters={showBlockCode(spellHosted(DEPLOYED_AND_GPU))}>
  {#snippet template()}<QueryBuilder initial={DEPLOYED_AND_GPU} />{/snippet}
</Story>

<!-- Everything by keyboard: Tab into the field, build a chip with the arrows and Enter, move onto it with the left arrow, edit its value with Enter and Tab, and remove it with Delete. -->
<Story name="Keyboard only" exportName="KeyboardOnly" play={playKeyboardOnly} parameters={showBlockCode(spellHosted())}>
  {#snippet template()}<QueryBuilder />{/snippet}
</Story>

<!-- Escape, once the list is closed, drops a draft, and focus returns to the entry. -->
<Story name="Abandon a draft" exportName="AbandonADraft" play={playAbandonADraft} parameters={showBlockCode(spellHosted())}>
  {#snippet template()}<QueryBuilder />{/snippet}
</Story>

<!-- Escape cancels an edit: a chip whose field was changed gets its clause back, and focus returns to the part the entry was on. -->
<Story name="Cancel an edit" exportName="CancelAnEdit" play={playCancelAnEdit} parameters={showBlockCode(spellHosted(DEPLOYED))}>
  {#snippet template()}<QueryBuilder initial={DEPLOYED} />{/snippet}
</Story>

<!-- Moving to the free-text entry mid-draft drops the draft, and the entry offers fields again. -->
<Story name="Leave a draft" exportName="LeaveADraft" play={playLeaveADraft} parameters={showBlockCode(spellHosted())}>
  {#snippet template()}<QueryBuilder />{/snippet}
</Story>

<!-- Tab writes what is typed into each part, and past a draft's last part commits the chip: focus returns to the entry, and the next Tab leaves the field. Shift+Tab from a draft's operator returns its field to the entry, as text: a chip keeps one Segment. -->
<Story name="Tab out of a draft" exportName="TabOutOfADraft" play={playTabOutOfADraft} parameters={showBlockCode(spellHosted())}>
  {#snippet template()}<QueryBuilder />{/snippet}
</Story>

<!-- Focus leaving the field commits an edit, with a value typed exactly in place of the one it held, and leaves focus where it went. -->
<Story name="End edit on blur" exportName="EndEditOnBlur" play={playEndEditOnBlur} parameters={showBlockCode(spellHosted(DEPLOYED, placeBeforeAButton))}>
  {#snippet template()}<div style="display: grid; gap: var(--dimension-200)"><QueryBuilder initial={DEPLOYED} /><button type="button">Elsewhere</button></div>{/snippet}
</Story>

<!-- Focus leaving for the page itself, as a press on its background does, commits an edit, or drops a draft still incomplete, and focus stays on the page. -->
<Story name="Leave to the page" exportName="LeaveToThePage" play={playLeaveToThePage} parameters={showBlockCode(spellHosted(DEPLOYED))}>
  {#snippet template()}<QueryBuilder initial={DEPLOYED} />{/snippet}
</Story>

<!-- Grouped suggestions with hints, a disabled option and the current one. -->
<Story name="Suggestions" play={playSuggestions} parameters={showBlockCode(suggestionsCode)}>
  {#snippet template()}<TextHost options={FIELDS} />{/snippet}
</Story>

<!-- While suggestions load, a spinner shows, and the status region says so once. -->
<Story name="Loading" play={playOpenSuggestions} parameters={showBlockCode(loadingCode)}>
  {#snippet template()}<TextHost loading loadingLabel="Loading suggestions" />{/snippet}
</Story>

<!-- With nothing to suggest, the empty text and a footer hint. -->
<Story name="Empty" play={playOpenSuggestions} parameters={showBlockCode(emptyCode)}>
  {#snippet template()}<TextHost emptyText="No matching fields" footer="Separate multiple values with commas" />{/snippet}
</Story>

<!-- The field and its clear control disabled. -->
<Story name="Disabled" play={playDisabled} parameters={showBlockCode(disabledCode)}>
  {#snippet template()}<QueryInput label="Filter machines" value="" hiddenLabel={(count) => `+${count} more`} onclear={() => {}} clearLabel="Clear filters and search" disabled><QueryChips label="Filters"><QueryChip id="clause-1" label="status is deployed" disabled onremove={() => {}} removeLabel="Remove status is deployed"><QueryChip.Segment onactivate={() => {}}>status</QueryChip.Segment><QueryChip.Segment onactivate={() => {}} condition="inclusion">is</QueryChip.Segment><QueryChip.Segment onactivate={() => {}}>deployed</QueryChip.Segment></QueryChip></QueryChips></QueryInput>{/snippet}
</Story>

<!-- Unfocused, the field holds one line, fades its end and shows the words for the chips that do not fit; focused, it wraps over what follows. The field is just wider than the query bar's narrow form, which hides the chips. -->
<Story name="Hidden chips" exportName="HiddenChips" play={playHiddenChips} parameters={showBlockCode(spellHosted(MANY, placeInANarrowBox))}>
  {#snippet template()}<div><QueryBuilder inlineSize="38rem" initial={MANY} /><p>Content after the field, which the focused field overlays.</p></div>{/snippet}
</Story>

<!-- At the bottom of the viewport the suggestions open above the entry, where there is room. -->
<Story name="At the bottom" exportName="AtTheBottom" play={playAtTheBottom} parameters={showBlockCode(spellHosted(undefined, placeAtTheBottom))}>
  {#snippet template()}<div style="display: grid; align-content: end; min-block-size: calc(100dvh - 2 * var(--dimension-300))"><QueryBuilder /></div>{/snippet}
</Story>

<!-- On a page one surface up, the suggestions sit one surface above it. -->
<Story name="On a surface" exportName="OnASurface" parameters={showBlockCode(spellHosted(undefined, placeOnASurface))}>
  {#snippet template()}<div class="surface" style="padding: var(--dimension-300); background: var(--surface-color-background)"><QueryBuilder /></div>{/snippet}
</Story>

<!-- Density comes from the scope. -->
<Story name="Density" parameters={showBlockCode(spellHosted(DEPLOYED, placeInADenseScope))}>
  {#snippet template()}<div style="display: grid; gap: var(--dimension-300)">{#each ["comfortable", "dense"] as density (density)}<div class={density}><QueryBuilder initial={DEPLOYED} /></div>{/each}</div>{/snippet}
</Story>

<!-- As the server sends it, for a host that can spell addresses: a plain search input in its GET form, with no toolbar, combobox or suggestions. -->
<Story name="Without scripts" exportName="WithoutScripts" play={playWithoutScripts} parameters={showBlockCode(withoutScriptsCode)}>
  {#snippet template()}<ServerDrawing page={TextHost} props={{ method: "get", name: "q", clearHref: "?", clearLabel: "Clear filters and search" }} />{/snippet}
</Story>

<!-- As the server sends it, without a `name` or an address to clear to, as under a query kept in memory: the entry and the clear button are inert until scripts run. -->
<Story name="Without addresses" exportName="WithoutAddresses" play={playWithoutAddresses} parameters={showBlockCode(withoutAddressesCode)}>
  {#snippet template()}<ServerDrawing page={TextHost} props={{ onclear: () => {}, clearLabel: "Clear filters and search" }} />{/snippet}
</Story>
