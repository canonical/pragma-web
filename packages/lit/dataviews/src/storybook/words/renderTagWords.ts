import type { TemplateResult } from "lit";
import renderFilterOptions from "../../lib/elements/DataViewsQueryBar/common/renderFilterOptions.js";
import type { BlockContext } from "../blocks/index.js";
import { TAGS } from "./constants.js";

/**
 * Several tags at once, as checkboxes behave. Story-only.
 *
 * @param context - The story's host, which keeps the tags chosen.
 * @returns The words.
 */
export default function renderTagWords({
  scripted,
  state,
  set,
}: BlockContext): TemplateResult {
  const tags = (state.tags as readonly string[] | undefined) ?? ["ex-gpu"];
  return renderFilterOptions({
    id: "tags",
    label: "Tags",
    multiple: true,
    scripted,
    options: TAGS.map((tag) => ({
      value: tag,
      label: tag,
      current: tags.includes(tag),
      onSelect: () =>
        set({
          tags: tags.includes(tag)
            ? tags.filter((held) => held !== tag)
            : [...tags, tag],
        }),
    })),
  });
}
