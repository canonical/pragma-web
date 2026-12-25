import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, fn } from "storybook/test";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import {
  findFramedPage,
  loadServerPage,
  queryDeep,
  renderWithoutScripts,
} from "../../../../storybook/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderQueryChip from "./renderQueryChip.js";
import renderQueryChips from "./renderQueryChips.js";
import type { ChipSegment } from "./types.js";

/** The group's own options, as a story sets them. */
type StoryArgs = { readonly label?: string };

const meta = {
  title: "groups/QueryChips",
  tags: ["experimental"],
  args: {
    label: "Filters",
  },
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

/** The clauses that narrow a collection, as one named list. */
export const Default: Story = {
  render: ({ label }) => renderBlock(() => renderQueryChips({ label, chips })),
};

/** The chips wrap onto new lines when the row runs out of room. */
export const Wrapping: Story = {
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
