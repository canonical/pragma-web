/*
 * Past the size a file usually keeps: the stories of the chip are the twins of
 * those React keeps in one file under the same title, in the same order, so
 * the two are read side by side, and they share this file's fixtures.
 */
import type { ArgTypes, Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import {
  type BlockContext,
  renderBlock,
} from "../../../../storybook/blocks/index.js";
import { withRightToLeft } from "../../../../storybook/decorators/index.js";
import {
  describeOption,
  findFramedPage,
  queryDeep,
  readFocus,
  renderWithoutScripts,
  showBlockCode,
} from "../../../../storybook/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderQueryChip from "./renderQueryChip.js";
import type { ChipEntry, ChipSegment, QueryChipProps } from "./types.js";

/** The chip's own options, as a story's controls set them. */
type StoryArgs = Pick<QueryChipProps, "severity" | "unity" | "disabled"> & {
  /** The name of the remove control, on a story whose chip has one to name. */
  readonly removeLabel?: string;
};

/** What the block is: a function has no docs data of its own to read. */
const INTRODUCTION = `A query chip shows one clause as a row of parts that are read together and changed one at a time, such as a field, an operator and a value: a segment for each settled part, and at most one entry for the part being typed. Unlike a plain chip, whose value is one piece of text and whose action is filtering or dismissal, each part of a query chip can be chosen and changed on its own. It knows nothing about queries: its host composes the parts and hears which one was activated.

Before scripts run no part takes focus or text: the segments are plain text, and the remove control is a link where the host gives an address.

Private: \`ds-data-views-query-bar\` draws it from the template function \`renderQueryChip\`, and no entry of the package exports it. Its options below are what the bar gives it.`;

/** The chip's options. A story reads three of them from its controls. */
const OPTIONS = {
  parts: describeOption(
    "readonly (ChipSegment | ChipEntry)[]",
    "The chip's settled parts and at most one entry, in order. A segment is a piece of text, which may be activated; the entry is the part being typed.",
    { required: true },
  ),
  id: describeOption(
    "string",
    "The chip's own id in its shadow root; a chip in a toolbar has one.",
  ),
  label: describeOption(
    "string",
    "The whole clause in words, which names the group of the chip's parts.",
  ),
  severity: {
    ...describeOption(
      '"information" | "warning" | "error"',
      `The chip's tone, read by every part. Only \`error\` carries behaviour: the clause is refused, and the first segment shows the error's glyph and gives the reason in its \`description\`.`,
    ),
    options: [undefined, "information", "warning", "error"],
    control: { type: "radio" },
  },
  unity: {
    ...describeOption(
      '"separated" | "joined"',
      "How the parts hold together: `separated` makes each part its own target, `joined` makes the chip one target.",
      { initial: '"separated"' },
    ),
    options: ["separated", "joined"],
    control: { type: "radio" },
  },
  disabled: {
    ...describeOption(
      "boolean",
      "Disables the chip's parts and its remove control.",
      { initial: "false" },
    ),
    control: "boolean",
  },
  remove: describeOption(
    "{ label: string; href?: string; control?: string; onRemove?: () => void }",
    'The control that removes the chip, shown when given. `label` names it, such as "Remove status is deployed"; with an `href` it is a link, so that removal works before scripts run; `control` is its id in a toolbar.',
  ),
  control: describeOption(
    "string",
    "The id a host that moves focus finds the chip itself by.",
  ),
  tabStop: describeOption(
    "string",
    "The id of the control that holds the toolbar's one tab stop; undefined for a chip in no toolbar, whose controls are tab stops of their own.",
  ),
  prefix: describeOption("string", "What the ids inside the chip start with.", {
    required: true,
  }),
  scripted: describeOption(
    "boolean",
    "Whether scripts run the host: false where a server draws it, and in the drawing that takes over its page.",
    { required: true },
  ),
} satisfies Required<ArgTypes<QueryChipProps>>;

const meta = {
  title: "components/QueryChip",
  tags: ["experimental"],
  argTypes: OPTIONS,
  parameters: { docs: { description: { component: INTRODUCTION } } },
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

/** One clause of field, operator and value, as a story's code spells it. */
const CLAUSE_CODE = `const parts = [
  { kind: "segment", key: "field", text: "status" },
  { kind: "segment", key: "operator", text: "is any of", condition: "inclusion" },
  { kind: "segment", key: "value", text: "deployed, ready" },
] as const;`;

/** The same clause, each part of which can be activated. */
const ACTIVE_CLAUSE_CODE = CLAUSE_CODE.replaceAll(" },", ", onActivate },");

/** A chip a host keeps in its toolbar, which holds the one tab stop. */
const spellToolbar = (chip: string): string =>
  `html\`<div role="toolbar" aria-label="Query">
  \${${chip.replaceAll("\n", "\n  ")}}
</div>\``;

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
  parameters: showBlockCode(`${CLAUSE_CODE}

renderQueryChip({ prefix: "chip", scripted: true, parts })`),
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
  parameters: showBlockCode(`renderQueryChip({
  prefix: "chip",
  scripted: true,
  parts: [
    { kind: "segment", key: "field", text: "status" },
    // "inclusion", "exclusion", "match", "range" or "presence".
    { kind: "segment", key: "operator", text: "is not", condition: "exclusion" },
    { kind: "segment", key: "value", text: "failed" },
  ],
})`),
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
  parameters: showBlockCode(
    spellToolbar(`renderQueryChip({
  id: "draft",
  prefix: "draft",
  label: "status",
  tabStop: "draft:entry",
  scripted: true,
  parts: [
    { kind: "segment", key: "field", text: "status", onActivate },
    {
      kind: "entry",
      key: "entry",
      control: "draft:entry",
      label: "Operator and value for status",
      placeholder: "is, is not, contains…",
      value,
      onInput,
    },
  ],
})`),
  ),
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
  parameters: showBlockCode(
    spellToolbar(`renderQueryChip({
  id: "formatted",
  prefix: "formatted",
  label: "created after",
  tabStop: "formatted:entry",
  scripted: true,
  parts: [
    { kind: "segment", key: "field", text: "created", onActivate },
    { kind: "segment", key: "operator", text: "after", condition: "range", onActivate },
    {
      kind: "entry",
      key: "entry",
      control: "formatted:entry",
      label: "Date for created after",
      template: "YYYY-MM-DD",
      formatDescription: "Date, format YYYY-MM-DD",
      suffix: "UTC",
      value,
      onInput,
    },
  ],
})`),
  ),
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
  parameters: showBlockCode(
    spellToolbar(`renderQueryChip({
  id: "edited",
  prefix: "edited",
  label: \`status is any of \${value}\`,
  tabStop: isEditing ? "edited:entry" : "edited:field",
  scripted: true,
  parts: [
    { kind: "segment", key: "field", text: "status", control: "edited:field", onActivate },
    { kind: "segment", key: "operator", text: "is any of", condition: "inclusion", onActivate },
    // Activating the value swaps its segment for an entry, and Enter back.
    isEditing
      ? {
          kind: "entry",
          key: "entry",
          control: "edited:entry",
          label: "Value for status is any of",
          value,
          onInput,
        }
      : { kind: "segment", key: "value", text: value, onActivate },
  ],
})`),
  ),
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
  parameters: showBlockCode(`${CLAUSE_CODE}

html\`\${renderQueryChip({ prefix: "separated", unity: "separated", scripted: true, parts })}
  \${renderQueryChip({ prefix: "joined", unity: "joined", scripted: true, parts })}
  <!-- Flat: separated, with its component tokens set around it. -->
  <span
    style="display: contents; --query-chip-radius: 0; --query-chip-segment-background: transparent"
    >\${renderQueryChip({ prefix: "flat", scripted: true, parts })}</span
  >\``),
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
  parameters: showBlockCode(`${ACTIVE_CLAUSE_CODE}

const chip = { tabStop: "selected:field", scripted: true, parts };

// The same chips again with unity: "joined".
html\`<div role="toolbar" aria-label="Query">
  \${renderQueryChip({ ...chip, id: "selected", prefix: "selected" })}
  \${renderQueryChip({
    ...chip,
    id: "invalid",
    prefix: "invalid",
    parts: [
      { kind: "segment", key: "field", text: "status", onActivate },
      {
        kind: "segment",
        key: "value",
        text: "deploying",
        invalid: true,
        description: "Invalid: no such status",
        onActivate,
      },
    ],
  })}
  \${renderQueryChip({
    ...chip,
    id: "refused",
    prefix: "refused",
    severity: "error",
    parts: [
      {
        kind: "segment",
        key: "field",
        text: "cpu",
        description: "Refused: the source cannot filter on cpu",
        onActivate,
      },
    ],
  })}
  \${renderQueryChip({ ...chip, id: "disabled", prefix: "disabled", disabled: true })}
</div>\``),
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
  parameters: showBlockCode(`${CLAUSE_CODE}
const label = "Remove status is any of deployed, ready";

html\`\${renderQueryChip({ prefix: "button", scripted: true, parts, remove: { label, onRemove } })}
  \${renderQueryChip({ prefix: "link", scripted: true, parts, remove: { label, href: "?" } })}\``),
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
  parameters: showBlockCode(
    `${ACTIVE_CLAUSE_CODE.replace('text: "status"', 'text: "status", control: "status:field"')}

${spellToolbar(`renderQueryChip({
  id: "status",
  prefix: "status",
  label: "status is any of deployed, ready",
  // The control the host's arrow keys moved the one tab stop to.
  tabStop,
  scripted: true,
  parts,
  remove: {
    label: "Remove status is any of deployed, ready",
    control: "status:remove",
    onRemove,
  },
})`)}`,
  ),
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
  parameters: showBlockCode(`renderQueryChip({
  prefix: "chip",
  scripted: true,
  parts: [
    { kind: "segment", key: "field", text: "الحالة" },
    { kind: "segment", key: "operator", text: "هي", condition: "inclusion" },
    { kind: "segment", key: "value", text: "منشور" },
  ],
  remove: { label: "إزالة", onRemove },
})`),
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
  parameters: showBlockCode(`${CLAUSE_CODE}

renderQueryChip({
  prefix: "clause",
  scripted: false,
  parts,
  remove: { label: "Remove status is any of deployed, ready", href: "?" },
})`),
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
