/*
 * Past the size a file usually keeps: the stories of the field are the twins of
 * those React keeps in one file under the same title, in the same order, so
 * the two are read side by side, and they share this file's fixtures.
 */
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, userEvent, waitFor } from "storybook/test";
import {
  type BlockContext,
  renderBlock,
} from "../../../../storybook/blocks/index.js";
import { renderQueryBuilder } from "../../../../storybook/builder/index.js";
import {
  findFramedPage,
  queryDeep,
  readFocus,
  renderWithoutScripts,
} from "../../../../storybook/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderQueryChip from "./renderQueryChip.js";
import renderQueryChips from "./renderQueryChips.js";
import renderQueryInput from "./renderQueryInput.js";
import type { QueryInputProps, SuggestedOption } from "./types.js";

const meta = {
  title: "components/QueryInput",
  tags: ["experimental"],
  // The suggestions are a popover in the top layer, which escapes every
  // container, so each docs preview gets its own frame.
  parameters: {
    docs: { story: { inline: false, iframeHeight: "420px" } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Canvas = ReturnType<typeof queryDeep>;

const FIELDS: readonly SuggestedOption[] = [
  { id: "status", label: "status", hint: "6 values", group: "fields" },
  { id: "pool", label: "pool", hint: "3 values", group: "fields" },
  { id: "owner", label: "owner", disabled: true, group: "fields" },
  { id: "tags", label: "tags", current: true, group: "fields" },
  { id: "cpu", label: "≥ cpu", name: "at least cpu", group: "ranges" },
];

/** The clauses a story starts on: a status, and a pool beside it. */
const DEPLOYED = "status=deployed";
const DEPLOYED_AND_GPU = "status=deployed&pool=gpu";

const SUGGESTIONS = ".ds.query-input-suggestions";

/** Nothing: what a control does where its story only shows it. */
const ignore = (): void => undefined;

/**
 * A host that holds the text and shows a fixed list of suggestions while the
 * entry has focus: the suggestions are a popover, which its host shows and
 * hides.
 */
const renderTextHost = (
  { scripted, state, set }: BlockContext,
  props: Partial<QueryInputProps> = {},
): TemplateResult => {
  const show =
    (open: boolean) =>
    ({ currentTarget }: FocusEvent): void => {
      set({ open });
      (currentTarget as Element)
        .querySelector<HTMLElement>(SUGGESTIONS)
        ?.togglePopover(open);
    };
  return html`<div @focusin=${show(true)} @focusout=${show(false)}>
    ${renderQueryInput({
      label: "Filter machines",
      placeholder: "Search or filter",
      options: [],
      ...props,
      value: (state.value as string | undefined) ?? "",
      open: state.open === true,
      highlighted: state.highlighted as string | undefined,
      scripted,
      onInput: (value) => set({ value }),
      onHighlight: (highlighted) => set({ highlighted }),
    })}
  </div>`;
};

/** The field's own entry, by its name. */
const findEntry = (canvas: Canvas): HTMLInputElement =>
  canvas.getByRole("combobox", { name: "Filter machines" });

/** The option with this name, in the suggestions' top-layer popover. */
const findOption = (
  canvas: Canvas,
  name: string | RegExp,
): Promise<HTMLElement> => canvas.findByRole("option", { hidden: true, name });

/** Something in the builder's bar, by a selector in the bar's own tree. */
const findInBar = (
  canvasElement: HTMLElement,
  selector: string,
): HTMLElement | null =>
  canvasElement
    .querySelector("ds-data-views-query-bar")
    ?.shadowRoot?.querySelector<HTMLElement>(selector) ?? null;

/** Wait until this element, found again each time, has the focus. */
const expectFocusOn = (find: () => Element): Promise<void> =>
  waitFor(() => expect(readFocus()).toBe(find()));

/**
 * Type a field's name and choose it: the field becomes a chip, and the chip's
 * own entry takes its operator.
 */
export const Default: Story = {
  render: () => renderQueryBuilder(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.type(findEntry(canvas), "sta");
    await userEvent.click(await findOption(canvas, /^status/));
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Operator for status" }),
    );
  },
};

/** Choose a field, an operator and a value, and the chip is complete. */
export const BuildAChip: Story = {
  name: "Build a chip",
  render: () => renderQueryBuilder(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.type(findEntry(canvas), "status");
    // Enter with nothing highlighted chooses the field typed exactly.
    await userEvent.keyboard("{Enter}");
    await userEvent.click(await findOption(canvas, /^is any of/));
    await userEvent.click(await findOption(canvas, "deployed"));
    // A choice takes several values: Enter again applies them.
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is deployed" }),
      ).toBeInTheDocument(),
    );
    await expectFocusOn(() => findEntry(canvas));
  },
};

/**
 * Activate a part of a chip to edit it: the entry takes its place, a pick
 * replaces it, and Enter applies it.
 */
export const EditAChip: Story = {
  name: "Edit a chip",
  render: () => renderQueryBuilder({ initial: DEPLOYED }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed" }),
    );
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for status" }),
    );
    await userEvent.click(await findOption(canvas, "ready"));
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is ready" }),
      ).toBeInTheDocument(),
    );
    await expectFocusOn(() => canvas.getByRole("button", { name: "ready" }));
    // The list closes with the entry it served.
    await waitFor(() =>
      expect(
        findInBar(canvasElement, SUGGESTIONS)?.matches(":popover-open"),
      ).toBe(false),
    );
  },
};

/** Remove a chip with its remove control. */
export const RemoveAChip: Story = {
  name: "Remove a chip",
  render: () => renderQueryBuilder({ initial: DEPLOYED_AND_GPU }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Remove status is deployed" }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("group", { name: "status is deployed" }),
      ).toBeNull(),
    );
    await expect(
      canvas.getByRole("group", { name: "pool is gpu" }),
    ).toBeInTheDocument();
    // The stop moves to the chip before it, the last one left.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "pool" })).toHaveAttribute(
        "tabindex",
        "0",
      ),
    );
  },
};

/**
 * Removing another chip while one is being edited ends that edit: the
 * edited chip gets its clause back and takes the stop.
 */
export const RemoveAnotherChipMidEdit: Story = {
  name: "Remove another chip mid-edit",
  render: () => renderQueryBuilder({ initial: DEPLOYED_AND_GPU }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed" }),
    );
    await canvas.findByRole("combobox", { name: "Value for status" });
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove pool is gpu" }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("combobox", { name: "Value for status" }),
      ).toBeNull(),
    );
    await expect(
      canvas.getByRole("group", { name: "status is deployed" }),
    ).toBeInTheDocument();
    await expect(
      canvas.queryByRole("group", { name: "pool is gpu" }),
    ).toBeNull();
  },
};

/** Clear every chip and the text at once. */
export const Clear: Story = {
  render: () => renderQueryBuilder({ initial: DEPLOYED_AND_GPU }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Clear filters and search" }),
    );
    await waitFor(() => expect(canvas.queryByRole("list")).toBeNull());
    await expectFocusOn(() => findEntry(canvas));
  },
};

/**
 * Everything by keyboard: from the field's entry, build a chip with the
 * arrows and Enter, move onto it with the left arrow, edit its value with
 * Enter and Tab, and remove it with Delete.
 */
export const KeyboardOnly: Story = {
  name: "Keyboard only",
  render: () => renderQueryBuilder(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const entry = findEntry(canvas);
    const findPoolChip = () => canvas.getByRole("button", { name: "pool" });
    // Tab does not enter a shadow root from a play: the stop takes focus.
    entry.focus();
    await expectFocusOn(() => entry);
    await userEvent.keyboard("pool");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Operator for pool" }),
    );
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for pool" }),
    );
    // The value joins the chip, and Enter again applies it.
    await userEvent.keyboard("{ArrowDown}{Enter}{Enter}");
    await expectFocusOn(() => entry);
    await expect(
      canvas.getByRole("group", { name: "pool is default" }),
    ).toBeInTheDocument();
    await userEvent.keyboard("{ArrowLeft}");
    await expectFocusOn(findPoolChip);
    await userEvent.keyboard("{Enter}");
    await expectFocusOn(() => canvas.getByRole("combobox", { name: "Field" }));
    await userEvent.keyboard("{Tab}{Tab}");
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for pool" }),
    );
    // A pick replaces the held value.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "pool is gpu" }),
      ).toBeInTheDocument(),
    );
    // Focus returns to the part that was edited.
    await expectFocusOn(() => canvas.getByRole("button", { name: "gpu" }));
    // The right arrow moves back to the entry, Backspace in it to the last
    // chip, and Delete removes that.
    await userEvent.keyboard("{ArrowRight}");
    await expectFocusOn(() => entry);
    await userEvent.keyboard("{Backspace}");
    await expectFocusOn(findPoolChip);
    await userEvent.keyboard("{Delete}");
    await waitFor(() => expect(canvas.queryByRole("list")).toBeNull());
    await expectFocusOn(() => entry);
  },
};

/** Escape, once the list is closed, drops a draft, and focus returns to the entry. */
export const AbandonADraft: Story = {
  name: "Abandon a draft",
  render: () => renderQueryBuilder(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.type(findEntry(canvas), "sta");
    await userEvent.click(await findOption(canvas, /^status/));
    await canvas.findByRole("combobox", { name: "Operator for status" });
    await userEvent.keyboard("{Escape}{Escape}");
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await expectFocusOn(() => findEntry(canvas));
  },
};

/**
 * Escape cancels an edit: a chip whose field was changed gets its clause
 * back, and focus returns to the part the entry was on.
 */
export const CancelAnEdit: Story = {
  name: "Cancel an edit",
  render: () => renderQueryBuilder({ initial: DEPLOYED }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "status" }),
    );
    await canvas.findByRole("combobox", { name: "Field" });
    await userEvent.click(await findOption(canvas, /^pool/));
    // The entry moves to the value, and keeps focus as it moves.
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for pool" }),
    );
    await userEvent.keyboard("{Escape}{Escape}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is deployed" }),
      ).toBeInTheDocument(),
    );
    await expectFocusOn(() => canvas.getByRole("button", { name: "deployed" }));
  },
};

/**
 * Moving to the free-text entry mid-draft drops the draft, and the entry
 * offers fields again.
 */
export const LeaveADraft: Story = {
  name: "Leave a draft",
  render: () => renderQueryBuilder(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const entry = findEntry(canvas);
    await userEvent.type(entry, "sta");
    await userEvent.click(await findOption(canvas, /^status/));
    await canvas.findByRole("combobox", { name: "Operator for status" });
    await userEvent.click(entry);
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await expect(await findOption(canvas, /^pool/)).toBeInTheDocument();
  },
};

/**
 * Tab writes what is typed into each part, and past a draft's last part
 * commits the chip: focus returns to the entry, and the next Tab leaves the
 * field. Shift+Tab from a draft's operator returns its field to the entry,
 * as text: a chip keeps one segment.
 */
export const TabOutOfADraft: Story = {
  name: "Tab out of a draft",
  render: () => renderQueryBuilder(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const findOperator = () =>
      canvas.getByRole("combobox", { name: "Operator for status" });
    await userEvent.type(findEntry(canvas), "status");
    await userEvent.keyboard("{Enter}");
    await expectFocusOn(findOperator);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expectFocusOn(() => findEntry(canvas));
    await expect(findEntry(canvas)).toHaveValue("status");
    await expect(canvas.queryByRole("group")).toBeNull();
    await userEvent.keyboard("{Enter}");
    await expectFocusOn(findOperator);
    // A typed `:` settles the operator and moves on to the value.
    await userEvent.keyboard(":");
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for status" }),
    );
    await userEvent.keyboard("ready{Tab}");
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "status is ready" }),
      ).toBeInTheDocument(),
    );
    await expectFocusOn(() => findEntry(canvas));
  },
};

/**
 * Focus leaving the field commits an edit, with a value typed exactly in
 * place of the one it held, and leaves focus where it went.
 */
export const EndEditOnBlur: Story = {
  name: "End edit on blur",
  render: () =>
    html`<div style="display: grid; gap: var(--dimension-200)">
      ${renderQueryBuilder({ initial: DEPLOYED })}
      <button type="button">Elsewhere</button>
    </div>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed" }),
    );
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for status" }),
    );
    await userEvent.keyboard("ready");
    const elsewhere = canvas.getByRole("button", { name: "Elsewhere" });
    await userEvent.click(elsewhere);
    await waitFor(() =>
      expect(
        canvas.queryByRole("combobox", { name: "Value for status" }),
      ).toBeNull(),
    );
    await expect(
      canvas.getByRole("group", { name: "status is ready" }),
    ).toBeInTheDocument();
    await expect(elsewhere).toHaveFocus();
  },
};

/**
 * Focus leaving for the page itself, as a press on its background does,
 * commits an edit, or drops a draft still incomplete, and focus stays on
 * the page.
 */
export const LeaveToThePage: Story = {
  name: "Leave to the page",
  render: () => renderQueryBuilder({ initial: DEPLOYED }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const leaveToThePage = async () => {
      (readFocus() as HTMLElement | null)?.blur();
      await userEvent.pointer({ keys: "[MouseLeft]", target: document.body });
      // The leave commits the edit or drops the draft: its field is gone.
      await waitFor(() =>
        expect(
          canvas.queryByRole("combobox", { name: /^(Value|Operator) for / }),
        ).toBeNull(),
      );
      await expect(document.body).toHaveFocus();
    };
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed" }),
    );
    await expectFocusOn(() =>
      canvas.getByRole("combobox", { name: "Value for status" }),
    );
    await userEvent.keyboard("ready");
    await leaveToThePage();
    await expect(
      canvas.getByRole("group", { name: "status is ready" }),
    ).toBeInTheDocument();
    await userEvent.click(findEntry(canvas));
    await userEvent.keyboard("pool{Enter}");
    await canvas.findByRole("combobox", { name: "Operator for pool" });
    await leaveToThePage();
    await expect(canvas.queryByRole("group", { name: "pool" })).toBeNull();
    await expect(findEntry(canvas)).toHaveAttribute("aria-expanded", "false");
  },
};

/** Grouped suggestions with hints, a disabled option and the current one. */
export const Suggestions: Story = {
  render: () =>
    renderBlock((context) => renderTextHost(context, { options: FIELDS })),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(findEntry(canvas));
    await userEvent.hover(await findOption(canvas, /^pool/));
    await waitFor(() =>
      expect(findEntry(canvas)).toHaveAttribute(
        "aria-activedescendant",
        expect.stringMatching(/./),
      ),
    );
  },
};

/** Opens the suggestions by focusing the entry. */
const openSuggestions: NonNullable<Story["play"]> = async ({
  canvasElement,
}) => {
  const canvas = queryDeep(canvasElement);
  await userEvent.click(findEntry(canvas));
  await waitFor(() =>
    expect(findEntry(canvas)).toHaveAttribute("aria-expanded", "true"),
  );
};

/** While suggestions load, a spinner shows, and the status region says so once. */
export const Loading: Story = {
  render: () =>
    renderBlock((context) =>
      renderTextHost(context, {
        loading: true,
        loadingLabel: "Loading suggestions",
      }),
    ),
  play: openSuggestions,
};

/** With nothing to suggest, the empty text and a footer hint. */
export const Empty: Story = {
  render: () =>
    renderBlock((context) =>
      renderTextHost(context, {
        emptyText: "No matching fields",
        footer: "Separate multiple values with commas",
      }),
    ),
  play: openSuggestions,
};

/** The field and its clear control disabled. */
export const Disabled: Story = {
  render: () =>
    renderBlock(({ scripted }) =>
      renderQueryInput({
        label: "Filter machines",
        value: "",
        options: [],
        disabled: true,
        scripted,
        hiddenLabel: (count) => `+${count} more`,
        clear: { label: "Clear filters and search", onClear: ignore },
        onInput: ignore,
        chips: renderQueryChips({
          label: "Filters",
          chips: [
            {
              key: "clause-1",
              chip: renderQueryChip({
                id: "clause-1",
                prefix: "clause-1",
                label: "status is deployed",
                disabled: true,
                tabStop: "entry",
                scripted,
                remove: {
                  label: "Remove status is deployed",
                  control: "clause-1:remove",
                  onRemove: ignore,
                },
                parts: [
                  { text: "status" },
                  { text: "is", condition: "inclusion" as const },
                  { text: "deployed" },
                ].map((part, at) => ({
                  kind: "segment" as const,
                  key: String(at),
                  control: `clause-1:${at}`,
                  onActivate: ignore,
                  ...part,
                })),
              }),
            },
          ],
        }),
      }),
    ),
  play: async ({ canvasElement }) => {
    // The entry, every chip's parts and both controls are disabled.
    const controls =
      canvasElement
        .querySelector("story-blocks")
        ?.shadowRoot?.querySelectorAll<HTMLButtonElement>(
          ".field button, .field input",
        ) ?? [];
    await expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) await expect(control).toBeDisabled();
  },
};

/**
 * Unfocused, the field holds one line, fades its end and shows the words for
 * the chips that do not fit; focused, it wraps over what follows.
 */
export const HiddenChips: Story = {
  name: "Hidden chips",
  render: () =>
    html`<div>
      ${renderQueryBuilder({
        // Just wider than the query bar's narrow form, which hides the chips.
        inlineSize: "38rem",
        initial:
          "status=deployed&status=ready&status=commissioning&pool=gpu&pool=storage&owner=alice&owner=bob&status__isNone=broken&pool__isNone=default",
      })}
      <p>Content after the field, which the focused field overlays.</p>
    </div>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const entry = await canvas.findByRole("combobox", {
      name: "Filter machines",
    });
    const row = (
      findInBar(canvasElement, ".field") as HTMLElement
    ).getBoundingClientRect();
    await waitFor(() =>
      expect(findInBar(canvasElement, ".hidden-count")).not.toBeNull(),
    );
    const box = entry.getBoundingClientRect();
    await expect(box.width).toBeGreaterThanOrEqual(24);
    await expect(box.right).toBeLessThanOrEqual(row.right);
  },
};

/**
 * At the bottom of the viewport the suggestions open above the entry, where
 * there is room.
 */
export const AtTheBottom: Story = {
  name: "At the bottom",
  render: () =>
    html`<div
      style="display: grid; align-content: end; min-block-size: calc(100dvh - 2 * var(--dimension-300))"
    >
      ${renderQueryBuilder()}
    </div>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const entry = findEntry(canvas);
    await userEvent.click(entry);
    // Where the bar is narrow its summary shows, and the entry searches only:
    // it suggests nothing, so there is no list to place.
    if (
      findInBar(canvasElement, ".ds.button.summary")?.checkVisibility() === true
    ) {
      return;
    }
    const list = await canvas.findByRole("listbox", { hidden: true });
    await waitFor(() =>
      expect(list.getBoundingClientRect().height).toBeGreaterThan(0),
    );
    await expect(list.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      entry.getBoundingClientRect().top,
    );
  },
};

/** On a Surface1 page, the suggestions sit at Surface2. */
export const OnASurface: Story = {
  name: "On a surface",
  render: () =>
    html`<div
      class="surface"
      style="padding: var(--dimension-300); background: var(--surface-color-background)"
    >
      ${renderQueryBuilder()}
    </div>`,
};

/** Density comes from the scope. */
export const Density: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--dimension-300)">
      ${["comfortable", "dense"].map(
        (density) =>
          html`<div class=${density}>
            ${renderQueryBuilder({ initial: DEPLOYED })}
          </div>`,
      )}
    </div>`,
};

/**
 * As the server sends it, for a host that can spell addresses: a plain
 * search input in its GET form, with no toolbar, combobox or suggestions.
 * The field stands here without a page to draw, so the form and the clear
 * link lead nowhere.
 */
export const WithoutScripts: Story = {
  name: "Without scripts",
  render: () =>
    renderWithoutScripts(
      serverBlocks.queryInput ?? "",
      "The field, before scripts run",
      { scripting: "waiting" },
    ),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    const entry = canvas.getByRole("searchbox", { name: "Filter machines" });
    await expect(entry).toBeEnabled();
    await expect(entry).toHaveAttribute("name", "q");
    await expect(
      canvas.getByRole("link", { name: "Clear filters and search" }),
    ).toHaveAttribute("href", "?");
    await expect(canvas.queryByRole("toolbar")).toBeNull();
    await expect(canvas.queryByRole("listbox", { hidden: true })).toBeNull();
  },
};

/**
 * As the server sends it, without a name or an address to clear to, as under
 * an in-memory query state: the entry and the clear button are inert until
 * scripts run.
 */
export const WithoutAddresses: Story = {
  name: "Without addresses",
  render: () =>
    renderWithoutScripts(
      serverBlocks.inertQueryInput ?? "",
      "The field with no address, before scripts run",
      { scripting: "waiting" },
    ),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("searchbox", { name: "Filter machines" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Clear filters and search" }),
    ).toBeDisabled();
  },
};
