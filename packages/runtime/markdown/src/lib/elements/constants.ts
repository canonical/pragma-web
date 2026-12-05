import { ADMONITION_KINDS } from "../admonitions/constants.js";
import type { ElementProperties } from "./types.js";

/** A heading id: a slug with the `user-content-` prefix. */
const HEADING_ID = /^user-content-/;

/**
 * Every property `readMarkdown` puts on an HTML element, sanitised or not,
 * with the values it gives them, by tag name. An element not listed carries
 * none. Read from the reader's output over every CommonMark example, the
 * corpus and the fixtures:
 *
 * - links: `href`, `title`; on a footnote reference, its `user-content-fnref-`
 *   id, `dataFootnoteRef` and `ariaDescribedBy`; on a back reference,
 *   `dataFootnoteBackref`, its `ariaLabel` and its class;
 * - images: `src`, `alt`, `title`;
 * - headings: their `user-content-` id; the footnotes heading, its fixed id
 *   and `sr-only` class;
 * - code: a `language-…` class;
 * - task lists: the checkbox (`type="checkbox"`, `checked`, `disabled`) and
 *   the classes of the list and its items;
 * - footnotes: the section's `dataFootnotes` and class, each note's
 *   `user-content-fn-` id;
 * - an ordered list's `start`, a table cell's `align`, and an admonition's
 *   `dataAdmonition`.
 *
 * The sanitising schema allows exactly these, and `guardTree` draws nothing
 * else on an HTML element, whether a tree was read sanitised or not, so a
 * stored tree can carry no property the reader could not have produced.
 */
export const ELEMENT_PROPERTIES: ElementProperties = {
  a: {
    href: "url",
    title: true,
    id: [/^user-content-fnref-/],
    dataFootnoteRef: [true],
    ariaDescribedBy: ["footnote-label"],
    dataFootnoteBackref: [""],
    ariaLabel: true,
    className: ["data-footnote-backref"],
  },
  blockquote: { dataAdmonition: ADMONITION_KINDS },
  code: { className: [/^language-./] },
  h1: { id: [HEADING_ID] },
  h2: { id: [HEADING_ID, "footnote-label"], className: ["sr-only"] },
  h3: { id: [HEADING_ID] },
  h4: { id: [HEADING_ID] },
  h5: { id: [HEADING_ID] },
  h6: { id: [HEADING_ID] },
  img: { src: "url", alt: true, title: true },
  input: { type: ["checkbox"], checked: [true, false], disabled: [true] },
  li: { id: [/^user-content-fn-/], className: ["task-list-item"] },
  ol: { start: true, className: ["contains-task-list"] },
  section: { dataFootnotes: [true], className: ["footnotes"] },
  td: { align: ["left", "center", "right"] },
  th: { align: ["left", "center", "right"] },
  ul: { className: ["contains-task-list"] },
};
