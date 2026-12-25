import type { ArgTypes, Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, fn } from "storybook/test";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import {
  describeOption,
  findFramedPage,
  loadServerPage,
  queryDeep,
  renderWithoutScripts,
  showBlockCode,
} from "../../../../storybook/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderQueryChip from "./renderQueryChip.js";
import renderQueryChips from "./renderQueryChips.js";
import type { ChipSegment } from "./types.js";

/** The group's own options, as a story sets them. */
type StoryArgs = { readonly label?: string };

/** What the block is: a function has no docs data of its own to read. */
const INTRODUCTION = `QueryChips is the set of clauses that narrow a collection, each shown as one query chip. It lays the chips out in a wrapping row and gives the set one accessible name. It holds query chips and nothing else.

Private: \`ds-data-views-query-bar\` draws it from the template function \`renderQueryChips\`, and no entry of the package exports it. Its options below are what the bar gives it.`;

/** The set's options. A story reads the name from its control. */
const OPTIONS = {
  chips: describeOption(
    "readonly { key: string; chip: TemplateResult }[]",
    "The query chips, each drawn by `renderQueryChip`, one list item each, under a key that stays its own.",
    { required: true },
  ),
  label: {
    ...describeOption(
      "string",
      "The accessible name of the set. Exactly one of `label` and `labelledBy` names it.",
    ),
    control: "text",
  },
  labelledBy: describeOption(
    "string",
    "The id of an element of the same tree whose text names the set.",
  ),
  className: describeOption("string", "A class its host adds to the list."),
} satisfies Required<ArgTypes<Parameters<typeof renderQueryChips>[0]>>;

const meta = {
  title: "groups/QueryChips",
  tags: ["experimental"],
  args: {
    label: "Filters",
  },
  argTypes: OPTIONS,
  parameters: { docs: { description: { component: INTRODUCTION } } },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const onRemove = fn();

/** A read-only chip of plain parts, removed by its one control. */
const drawChip = (
  key: string,
  removeLabel: string,
  segments: readonly Pick<ChipSegment, "text" | "condition">[],
): { readonly key: string; readonly chip: TemplateResult } => ({
  key,
  chip: renderQueryChip({
    prefix: key,
    scripted: true,
    remove: { label: removeLabel, onRemove },
    parts: segments.map((segment, at) => ({
      kind: "segment" as const,
      key: String(at),
      ...segment,
    })),
  }),
});

const chips = [
  drawChip("status", "Remove status is any of deployed, ready", [
    { text: "status" },
    { text: "is any of", condition: "inclusion" },
    { text: "deployed, ready" },
  ]),
  drawChip("cpu", "Remove cpu between 4 and 16", [
    { text: "cpu" },
    { text: "between", condition: "range" },
    { text: "4 and 16" },
  ]),
  drawChip("search", "Remove search web", [{ text: "web" }]),
];

/** The set over its chips, as a story's code spells it. */
const spellChips = (name: string, scripted = true): string =>
  `// Each chip is a clause: its parts, and the control that removes it.
const chips = [
  {
    key: "status",
    chip: renderQueryChip({
      prefix: "status",
      scripted: ${String(scripted)},
      parts: [
        { kind: "segment", key: "field", text: "status" },
        { kind: "segment", key: "operator", text: "is any of", condition: "inclusion" },
        { kind: "segment", key: "value", text: "deployed, ready" },
      ],
      remove: { label: "Remove status is any of deployed, ready", onRemove },
    }),
  },
];

${name}`;

/** The clauses that narrow a collection, as one named list. */
export const Default: Story = {
  parameters: showBlockCode(
    spellChips(`renderQueryChips({ label: "Filters", chips })`),
  ),
  render: ({ label }) => renderBlock(() => renderQueryChips({ label, chips })),
};

/** The chips wrap onto new lines when the row runs out of room. */
export const Wrapping: Story = {
  parameters: showBlockCode(
    spellChips(`html\`<div style="inline-size: 20rem">
  \${renderQueryChips({ label: "Filters", chips })}
</div>\``),
  ),
  render: ({ label }) =>
    html`<div style="inline-size: 20rem">
      ${renderBlock(() =>
        renderQueryChips({
          label,
          chips: [
            ...chips,
            drawChip("long", "Remove description", [
              { text: "description" },
              { text: "contains", condition: "match" },
              { text: "a value far too long to fit on one line of this row" },
            ]),
          ],
        }),
      )}
    </div>`,
  play: async ({ canvasElement }) => {
    // A long chip fits the row, its text cut short, rather than overflowing.
    const list = await queryDeep(canvasElement).findByRole("list");
    await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
  },
};

/** Named by a visible heading of the same tree, by its id. */
export const NamedByHeading: Story = {
  name: "Named by heading",
  parameters: showBlockCode(
    spellChips(`html\`<h2 id="applied-filters">Applied filters</h2>
  \${renderQueryChips({ labelledBy: "applied-filters", chips })}\``),
  ),
  render: () =>
    renderBlock(
      () =>
        html`<section>
          <h2 id="applied-filters">Applied filters</h2>
          ${renderQueryChips({ labelledBy: "applied-filters", chips })}
        </section>`,
    ),
};

/** The markup a server sends before any script runs. */
export const WithoutScripts: Story = {
  name: "Without scripts",
  parameters: showBlockCode(
    spellChips(`renderQueryChips({ label: "Filters", chips })`, false),
  ),
  loaders: [
    loadServerPage(
      serverBlocks,
      "queryChips",
      () => import("./blocks.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The chips, before scripts run", {
      scripting: "waiting",
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("list", { name: "Filters" }),
    ).toBeInTheDocument();
  },
};
