import { defaultComponents, type MarkdownComponents } from "../lib/index.js";
import { Counter, corpusComponents, SpreadingLink } from "./corpus/index.js";
import type { FixtureTags } from "./types.js";

/** The components map of each tag set a fixture can draw with. */
export const fixtureComponents: Readonly<
  Record<FixtureTags, MarkdownComponents>
> = {
  none: defaultComponents,
  corpus: { ...defaultComponents, ...corpusComponents },
  spreading: {
    ...defaultComponents,
    ...corpusComponents,
    Callout: SpreadingLink,
    Link: SpreadingLink,
  },
  counter: { ...defaultComponents, ...corpusComponents, Counter },
};
