/**
 * What a server sends for the stories of the query bar's blocks before any
 * script runs. Run in Node, as Storybook is built, and imported by the
 * stories as text.
 */
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import { renderStatusWords } from "../../../../storybook/words/index.js";
import renderQueryChip from "./renderQueryChip.js";
import renderQueryChips from "./renderQueryChips.js";
import type { ChipSegment } from "./types.js";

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
  /** One filter's words, with no address to lead to. */
  inertWords: draw((context) => renderStatusWords(context, "ready")),
};
