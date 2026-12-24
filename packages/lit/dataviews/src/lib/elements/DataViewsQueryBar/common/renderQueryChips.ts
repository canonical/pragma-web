import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";

const componentCssClassName = "ds query-chips";

/**
 * QueryChips is the set of clauses that narrow a collection, each shown as
 * one query chip. It lays the chips out in a wrapping row and gives the set
 * one accessible name.
 *
 * @implements ds:global_dataviews.group.query_chips
 *
 * @param props - The set's name, its chips, each under a key that stays its
 * own, and any class its host adds.
 * @returns The list.
 */
export default function renderQueryChips({
  label,
  labelledBy,
  chips,
  className,
}: {
  /** The set's name, or the id of what names it in the same tree. */
  readonly label?: string | undefined;
  readonly labelledBy?: string | undefined;
  readonly chips: readonly {
    readonly key: string;
    readonly chip: TemplateResult;
  }[];
  readonly className?: string | undefined;
}): TemplateResult {
  return html`<ul
    role="list"
    aria-label=${label ?? nothing}
    aria-labelledby=${labelledBy ?? nothing}
    class=${[componentCssClassName, className].filter(Boolean).join(" ")}
  >${repeat(
    chips,
    ({ key }) => key,
    ({ chip }) => html`<li>${chip}</li>`,
  )}</ul>`;
}
