/**
 * What a server sends for the stories of the query bar's blocks before any
 * script runs. Run in Node, as Storybook is built, and imported by the
 * stories as text.
 */
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import { renderStatusWords } from "../../../../storybook/words/index.js";
import renderButton from "../../../common/templates/renderButton.js";
import renderFilterButton from "./renderFilterButton.js";
import renderQueryChip from "./renderQueryChip.js";
import renderQueryChips from "./renderQueryChips.js";
import renderQueryInput from "./renderQueryInput.js";
import type { ChipSegment, QueryInputProps } from "./types.js";

/** A read-only chip of three plain parts, removed by its one control. */
const drawChip = (
  key: string,
  removeLabel: string,
  segments: readonly Pick<ChipSegment, "text" | "condition">[],
) => ({
  key,
  chip: renderQueryChip({
    prefix: key,
    scripted: false,
    remove: { label: removeLabel },
    parts: segments.map((segment, at) => ({
      kind: "segment" as const,
      key: String(at),
      ...segment,
    })),
  }),
});

/** The field at rest, with nothing typed and nothing to suggest. */
const drawField = (
  scripted: boolean,
  props: Pick<QueryInputProps, "name" | "clear">,
) =>
  renderQueryInput({
    label: "Filter machines",
    placeholder: "Search or filter",
    value: "",
    options: [],
    scripted,
    onInput: () => undefined,
    ...props,
  });

const draw = (block: Parameters<typeof renderBlock>[0]): string =>
  collectResultSync(render(renderBlock(block)));

export default {
  /** The chips' group, as one named list. */
  queryChips: draw(() =>
    renderQueryChips({
      label: "Filters",
      chips: [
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
      ],
    }),
  ),
  /** A chip with a remove link, and a draft one whose entry waits for scripts. */
  queryChip: draw(
    () =>
      html`<div
        style="display: flex; flex-direction: column; align-items: flex-start; gap: var(--dimension-200)"
      >
        ${renderQueryChip({
          prefix: "clause",
          scripted: false,
          remove: {
            label: "Remove status is any of deployed, ready",
            href: "?",
          },
          parts: [
            { kind: "segment", key: "field", text: "status" },
            {
              kind: "segment",
              key: "operator",
              text: "is any of",
              condition: "inclusion",
            },
            { kind: "segment", key: "value", text: "deployed, ready" },
          ],
        })}${renderQueryChip({
          id: "draft",
          prefix: "draft",
          unity: "joined",
          label: "status",
          tabStop: "draft:entry",
          scripted: false,
          remove: { label: "Remove status", control: "draft:remove" },
          parts: [
            {
              kind: "segment",
              key: "field",
              text: "status",
              onActivate: () => undefined,
            },
            {
              kind: "entry",
              key: "entry",
              control: "draft:entry",
              label: "Value for status",
              value: "",
              onInput: () => undefined,
            },
          ],
        })}
      </div>`,
  ),
  /** A filter button whose panel is a GET form, for a host with an address. */
  filterButton: draw(({ scripted }) =>
    renderFilterButton({
      id: "status",
      label: "Status",
      applied: 1,
      appliedLabel: "1 applied",
      scripted,
      content: html`<form
        method="get"
        style="display: grid; gap: var(--dimension-100)"
      >
        ${["deployed", "ready", "commissioning", "broken"].map(
          (value) =>
            html`<label
              style="display: flex; align-items: center; gap: var(--dimension-100); min-block-size: var(--dimension-300)"
              ><input
                type="checkbox"
                name="status"
                value=${value}
                ?checked=${value === "ready"}
              />${value}</label
            >`,
        )}${renderButton({
          type: "submit",
          importance: "secondary",
          label: "Apply",
        })}
      </form>`,
    }),
  ),
  /** The field in a GET form, for a host with an address. */
  queryInput: draw(
    ({ scripted }) =>
      html`<form method="get">
        ${drawField(scripted, {
          name: "q",
          clear: { label: "Clear filters and search", href: "?" },
        })}
      </form>`,
  ),
  /** The field with no name and no address to clear to. */
  inertQueryInput: draw(({ scripted }) =>
    drawField(scripted, { clear: { label: "Clear filters and search" } }),
  ),
  /** One filter's words, with no address to lead to. */
  inertWords: draw((context) => renderStatusWords(context, "ready")),
};
