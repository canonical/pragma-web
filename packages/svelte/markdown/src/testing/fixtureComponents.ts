import { defaultComponents, type MarkdownComponents } from "../lib/index.js";
import {
  Counter,
  corpusComponents,
  Emphasis,
  SpreadingButton,
  SpreadingInput,
  SpreadingLink,
} from "./corpus/index.js";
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
  // The fuzz pool's tags, drawn by components that name their props.
  fuzz: {
    ...defaultComponents,
    A: corpusComponents.Link,
    Button: Emphasis,
    Input: corpusComponents.Icon,
    Callout: Emphasis,
  },
  // The fuzz pool's tags; three spread every prop, the pattern not to follow.
  "fuzz-spreading": {
    ...defaultComponents,
    A: SpreadingLink,
    Button: SpreadingButton,
    Input: SpreadingInput,
    Callout: Emphasis,
  },
};
