/*
 * Past the size a file usually keeps: the stories of the chip are the twins of
 * those React keeps in one file under the same title, in the same order, so
 * the two are read side by side, and they share this file's fixtures.
 */
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import {
  type BlockContext,
  renderBlock,
} from "../../../../storybook/blocks/index.js";
import { withRightToLeft } from "../../../../storybook/decorators/index.js";
import {
  findFramedPage,
  queryDeep,
  readFocus,
  renderWithoutScripts,
} from "../../../../storybook/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderQueryChip from "./renderQueryChip.js";
import type { ChipEntry, ChipSegment, QueryChipProps } from "./types.js";

/** The chip's own options, as a story's controls set them. */
type StoryArgs = Pick<QueryChipProps, "severity" | "unity" | "disabled"> & {
  /** The name of the remove control, on a story whose chip has one to name. */
  readonly removeLabel?: string;
};

const meta = {
  title: "components/QueryChip",
  tags: ["experimental"],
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
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const ROW =
  "display: flex; flex-wrap: wrap; align-items: center; gap: var(--dimension-200)";
const COLUMN =
  "display: flex; flex-direction: column; align-items: flex-start; gap: var(--dimension-200)";

const onActivate = fn();
const onRemove = fn();

/** A settled part, read-only unless it is given something to do. */
const segment = (
  text: string,
  rest: Partial<Omit<ChipSegment, "kind" | "text">> = {},
): ChipSegment => ({ kind: "segment", key: text, text, ...rest });

/** A clause of field, operator and value, read-only. */
const CLAUSE = [
  segment("status"),
  segment("is any of", { condition: "inclusion" }),
  segment("deployed, ready"),
];

/** The same clause, each part of which can be activated. */
const activeClause = (first: string): ChipSegment[] => [
  segment("status", { control: first, onActivate }),
  segment("is any of", { condition: "inclusion", onActivate }),
  segment("deployed, ready", { onActivate }),
];

/** Whether an arrow key should move the caret of an input, not the stop. */
const isCaretMove = (event: KeyboardEvent): boolean => {
  const { target } = event;
  if (!(target instanceof HTMLInputElement)) return false;
  return event.key === "ArrowLeft"
    ? (target.selectionStart ?? 0) > 0
    : (target.selectionEnd ?? 0) < target.value.length;
};

/**
 * Host some chips in one roving toolbar, as a query input does: the arrow
 * keys move the tab stop, and focus, over the controls the chips name.
 */
const renderToolbar = (
  { state, set }: BlockContext,
  key: string,
  initial: string,
  draw: (tabStop: string) => unknown,
): TemplateResult => {
  const tabStop = (state[key] as string | undefined) ?? initial;
  return html`<div
    role="toolbar"
    aria-label="Query"
    style=${ROW}
    @keydown=${(event: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step === undefined || isCaretMove(event)) return;
      event.preventDefault();
      const controls = [
        ...(event.currentTarget as Element).querySelectorAll<HTMLElement>(
          "[data-control]:not(.remove, :disabled)",
        ),
      ];
      const at = controls.findIndex(
        ({ dataset }) => dataset.control === tabStop,
      );
      const next = controls.at((at + step) % controls.length);
      set({ [key]: next?.dataset.control ?? initial });
      next?.focus();
    }}
  >
    ${draw(tabStop)}
  </div>`;
};

/** A chip whose entry holds what is typed. */
const renderDraftChip = (
  { scripted, state, set }: BlockContext,
  tabStop: string,
  field: string,
): TemplateResult =>
  renderQueryChip({
    id: "draft",
    prefix: "draft",
    label: field,
    tabStop,
    scripted,
    parts: [
      segment(field, { onActivate }),
      {
        kind: "entry",
        key: "entry",
        control: "draft:entry",
        label: `Operator and value for ${field}`,
        placeholder: "is, is not, contains…",
        value: (state.draft as string | undefined) ?? "",
        onInput: (draft) => set({ draft }),
      },
    ],
  });

/** A clause of field, operator and value, read-only. */
export const Default: Story = {
  render: (args) =>
    renderBlock(({ scripted }) =>
      renderQueryChip({ ...args, prefix: "chip", scripted, parts: CLAUSE }),
    ),
};

/**
 * Each condition on the operator segment, with its tone and its mark.
 * Exclusion takes a negation tone of its own, apart from the other values'
 * and from every severity's.
 */
export const Operators: Story = {
  render: () =>
    renderBlock(
      ({ scripted }) =>
        html`<div style=${COLUMN}>
          ${(
            [
              CLAUSE,
              [
                segment("status"),
                segment("is not", { condition: "exclusion" }),
                segment("failed"),
              ],
              [
                segment("hostname"),
                segment("contains", { condition: "match" }),
                segment("web"),
              ],
              [
                segment("cpu"),
                segment("between", { condition: "range" }),
                segment("4 and 16"),
              ],
              [segment("owner"), segment("is set", { condition: "presence" })],
            ] as const
          ).map((parts, at) =>
            renderQueryChip({ prefix: `chip-${at}`, scripted, parts }),
          )}
        </div>`,
    ),
};

/** A draft chip: its field is chosen, and its entry takes the rest. */
export const Draft: Story = {
  render: () =>
    renderBlock((context) =>
      renderToolbar(context, "stop", "draft:entry", (tabStop) =>
        renderDraftChip(context, tabStop, "status"),
      ),
    ),
};

/**
 * An entry with a format template, whose untyped rest shows behind and after
 * what is typed, and a suffix. The template sizes the part, so it is never
 * cut off.
 */
export const Formatted: Story = {
  render: () =>
    renderBlock((context) =>
      renderToolbar(context, "stop", "formatted:entry", (tabStop) =>
        renderQueryChip({
          id: "formatted",
          prefix: "formatted",
          label: "created after",
          tabStop,
          scripted: context.scripted,
          parts: [
            segment("created", { onActivate }),
            segment("after", { condition: "range", onActivate }),
            {
              kind: "entry",
              key: "entry",
              control: "formatted:entry",
              label: "Date for created after",
              template: "YYYY-MM-DD",
              formatDescription: "Date, format YYYY-MM-DD",
              suffix: "UTC",
              value: (context.state.date as string | undefined) ?? "2026-1",
              onInput: (date) => context.set({ date }),
            },
          ],
        }),
      ),
    ),
  play: async ({ canvasElement }) => {
    const root = await waitFor(() => {
      const found = canvasElement.querySelector("story-blocks")?.shadowRoot;
      if (found?.querySelector(".template") == null) {
        throw new Error("No template yet.");
      }
      return found;
    });
    // The whole template shows inside its part, before the suffix.
    const template = root.querySelector(".template") as Element;
    const box = template.getBoundingClientRect();
    const entry = template.parentElement?.getBoundingClientRect();
    const suffix = root.querySelector(".suffix")?.getBoundingClientRect();
    const body = root.querySelector(".body");
    await expect(entry?.left ?? Number.NaN).toBeLessThanOrEqual(box.left);
    await expect(box.right).toBeLessThanOrEqual(suffix?.left ?? Number.NaN);
    await expect(box.right).toBeLessThanOrEqual(entry?.right ?? Number.NaN);
    // The body clips nothing.
    await expect(body?.scrollWidth).toBe(body?.clientWidth);
  },
};

/**
 * An edited chip: activating its value swaps that segment for an entry,
 * which takes focus, and Enter swaps it back.
 */
export const Edited: Story = {
  render: () =>
    renderBlock(({ scripted, state, set }) => {
      const value = (state.value as string | undefined) ?? "deployed, ready";
      const tabStop = (state.stop as string | undefined) ?? "edited:field";
      // The host edits a part by moving the stop, and focus, onto the entry
      // it swaps in, once that is drawn.
      const moveStop = (stop: string, toolbar: Element): void => {
        set({ stop });
        requestAnimationFrame(() =>
          toolbar
            .querySelector<HTMLElement>(`[data-control="${stop}"]`)
            ?.focus(),
        );
      };
      const editing: ChipEntry = {
        kind: "entry",
        key: "entry",
        control: "edited:entry",
        label: "Value for status is any of",
        value,
        onInput: (next) => set({ value: next }),
      };
      return html`<div
        role="toolbar"
        aria-label="Query"
        style=${ROW}
        @keydown=${(event: KeyboardEvent) => {
          if (event.key === "Enter" && tabStop === "edited:entry") {
            moveStop("edited:field", event.currentTarget as Element);
          }
        }}
        @click=${(event: Event) => {
          const pressed = (event.target as Element).closest("button");
          if (pressed?.textContent?.trim() === value) {
            moveStop("edited:entry", event.currentTarget as Element);
          }
        }}
      >
        ${renderQueryChip({
          id: "edited",
          prefix: "edited",
          label: `status is any of ${value}`,
          tabStop,
          scripted,
          parts: [
            segment("status", { control: "edited:field", onActivate }),
            segment("is any of", { condition: "inclusion", onActivate }),
            tabStop === "edited:entry"
              ? editing
              : segment(value, { key: "value", onActivate }),
          ],
        })}
      </div>`;
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed, ready" }),
    );
    await waitFor(() => expect(readFocus()).toBe(canvas.getByRole("textbox")));
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(readFocus()).toBe(canvas.getByRole("button", { name: "status" })),
    );
  },
};

/**
 * The versions of the chip: `separated`, the default, where the surface
 * shows between the parts; `joined`, where a 1 px line does and the chip is
 * one target; and a flat form, which is `separated` with its component
 * tokens set on a container around it, not a value.
 */
export const Versions: Story = {
  render: () =>
    renderBlock(
      ({ scripted }) =>
        html`<div style=${COLUMN}>
          ${renderQueryChip({
            prefix: "separated",
            unity: "separated",
            scripted,
            parts: CLAUSE,
          })}${renderQueryChip({
            prefix: "joined",
            unity: "joined",
            scripted,
            parts: CLAUSE,
          })}<span
            style="display: contents; --query-chip-radius: 0; --query-chip-segment-background: transparent"
            >${renderQueryChip({ prefix: "flat", scripted, parts: CLAUSE })}</span
          >
        </div>`,
    ),
};

/** Selected, invalid, refused and disabled, in a toolbar, for each unity. */
export const States: Story = {
  render: () =>
    renderBlock(
      (context) =>
        html`<div style=${COLUMN}>
          ${(["separated", "joined"] as const).map((unity) =>
            renderToolbar(
              context,
              unity,
              `${unity}-selected:field`,
              (tabStop) => {
                const chip = (
                  name: string,
                  rest: Pick<QueryChipProps, "label" | "parts"> &
                    Partial<QueryChipProps>,
                ): TemplateResult =>
                  renderQueryChip({
                    id: `${unity}-${name}`,
                    prefix: `${unity}-${name}`,
                    unity,
                    tabStop,
                    scripted: context.scripted,
                    ...rest,
                  });
                return html`${chip("selected", {
                  label: "status is any of deployed, ready",
                  parts: activeClause(`${unity}-selected:field`),
                })}${chip("invalid", {
                  label: "status is deploying",
                  parts: [
                    segment("status", {
                      control: `${unity}-invalid:field`,
                      onActivate,
                    }),
                    segment("is", { condition: "inclusion", onActivate }),
                    segment("deploying", {
                      invalid: true,
                      description: "Invalid: no such status",
                      onActivate,
                    }),
                  ],
                })}${chip("refused", {
                  severity: "error",
                  label: "cpu is 4",
                  parts: [
                    segment("cpu", {
                      control: `${unity}-refused:field`,
                      description: "Refused: the source cannot filter on cpu",
                      onActivate,
                    }),
                    segment("is", { onActivate }),
                    segment("4", { onActivate }),
                  ],
                })}${chip("disabled", {
                  disabled: true,
                  label: "status is any of deployed, ready",
                  parts: activeClause(`${unity}-disabled:field`).map(
                    ({ control: _control, ...part }) => part,
                  ),
                })}`;
              },
            ),
          )}
        </div>`,
    ),
  play: async ({ canvasElement }) => {
    // Focus on a segment selects the first chip. Tab does not enter a
    // shadow root from a play, so the segment takes focus itself.
    const [status] = await queryDeep(canvasElement).findAllByRole("button", {
      name: "status",
    });
    status?.focus();
    await expect(readFocus()).toBe(status);
    await expect(status).toHaveAttribute("tabindex", "0");
  },
};

/** A remove control: a button, or a link that works before scripts run. */
export const Removable: Story = {
  render: () =>
    renderBlock(
      ({ scripted }) =>
        html`<div style=${ROW}>
          ${renderQueryChip({
            prefix: "button",
            scripted,
            parts: CLAUSE,
            remove: {
              label: "Remove status is any of deployed, ready",
              onRemove,
            },
          })}${renderQueryChip({
            prefix: "link",
            scripted,
            parts: CLAUSE,
            remove: {
              label: "Remove status is any of deployed, ready",
              href: "?",
            },
          })}
        </div>`,
    ),
};

/**
 * The host's arrow keys move the tab stop from chip to chip: onto each
 * chip's first segment, or onto its entry while it holds one. A chip takes
 * the stop from the host that draws it, as the id of the control that
 * holds it.
 */
export const InRovingContext: Story = {
  name: "In roving context",
  render: () =>
    renderBlock((context) =>
      renderToolbar(
        context,
        "stop",
        "status:field",
        (tabStop) =>
          html`${renderQueryChip({
            id: "status",
            prefix: "status",
            label: "status is any of deployed, ready",
            tabStop,
            scripted: context.scripted,
            parts: activeClause("status:field"),
            remove: {
              label: "Remove status is any of deployed, ready",
              control: "status:remove",
              onRemove,
            },
          })}${renderDraftChip(context, tabStop, "cpu")}`,
      ),
    ),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
    // Tab does not enter a shadow root from a play: the stop takes focus.
    status.focus();
    await expect(readFocus()).toBe(status);
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(readFocus()).toBe(canvas.getByRole("textbox")));
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(readFocus()).toBe(status));
  },
};

/** In a right-to-left context, the parts and the remove control mirror. */
export const RTL: Story = {
  name: "Right to left",
  decorators: [withRightToLeft],
  args: { removeLabel: "إزالة" },
  render: ({ removeLabel = "", ...args }) =>
    renderBlock(({ scripted }) =>
      renderQueryChip({
        ...args,
        prefix: "chip",
        scripted,
        parts: [
          segment("الحالة"),
          segment("هي", { condition: "inclusion" }),
          segment("منشور"),
        ],
        remove: { label: removeLabel, onRemove },
      }),
    ),
};

/**
 * The markup a server sends before any script runs: plain-text segments, no
 * entry, a remove link where the host gives an address, and an inert remove
 * button where it does not. The chip stands here without a page to draw, so
 * the link leads nowhere.
 */
export const WithoutScripts: Story = {
  name: "Without scripts",
  render: () =>
    renderWithoutScripts(
      serverBlocks.queryChip ?? "",
      "The chips, before scripts run",
      { scripting: "waiting" },
    ),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("link", {
        name: "Remove status is any of deployed, ready",
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Remove status" }),
    ).toBeDisabled();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};
