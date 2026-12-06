import { defaultComponents } from "../elements/index.js";
import type { MarkdownComponents } from "../types.js";
import StoryCallout from "./StoryCallout.fixtures.svelte";
import StoryCounter from "./StoryCounter.fixtures.svelte";

/** The design-system elements, and two tags a text may use. */
export const storyComponents: MarkdownComponents = {
  ...defaultComponents,
  Callout: StoryCallout,
  Counter: StoryCounter,
};

/** A document using the GitHub-flavoured Markdown the package reads. */
export const plainDocument = `# Release notes

Version 2 reads **GitHub-flavoured Markdown**, with \`inline code\`,
~~strikethrough~~ and [links](https://ubuntu.com).

> [!NOTE]
> Admonitions become announcements.

| Feature | Status |
| :------ | -----: |
| Tables  | Ready  |
| Tasks   | Ready  |

- [x] Read the text
- [ ] Draw it

\`\`\`ts
const answer = 42;
\`\`\`

A claim with a footnote.[^1]

[^1]: The source.
`;

/** The same kind of document, using the two tags. */
export const tagDocument = `# Release notes

<Callout heading="Heads up">

Tags take **Markdown** inside them, and quoted string attributes.

</Callout>

Try the button: <Counter label="Clicks" />
`;

/** The tag document with raw HTML in it, which is not a tag. */
export const fallbackDocument = `${tagDocument}
Raw HTML such as <kbd>Ctrl</kbd> is not a tag: a text that uses it is read
as plain Markdown instead.
`;
