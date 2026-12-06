import {
  admonitionDocument,
  duplicateHeadingsDocument,
  footnoteDocument,
  gfmDocument,
  hardBreakAdmonitionDocument,
  hostileDocument,
  proseDocument,
} from "@canonical/markdown-core/testing";

/**
 * The documents both drawers render with their default components, sanitised
 * and not, to compare the design-system elements they draw through.
 */
export const goldenCases: Readonly<
  Record<string, { readonly source: string; readonly sanitize: boolean }>
> = Object.fromEntries(
  Object.entries({
    gfm: gfmDocument,
    admonitions: admonitionDocument,
    "hard-break-admonition": hardBreakAdmonitionDocument,
    "duplicate-headings": duplicateHeadingsDocument,
    footnotes: footnoteDocument,
    hostile: hostileDocument,
    prose: proseDocument,
  }).flatMap(([name, source]) => [
    [name, { source, sanitize: true }],
    [`${name}-unsanitised`, { source, sanitize: false }],
  ]),
);
