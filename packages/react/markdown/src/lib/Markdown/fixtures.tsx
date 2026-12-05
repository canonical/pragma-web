import { Announcement, Button } from "@canonical/react-ds-global";
import { type ReactElement, useState } from "react";
import { defaultComponents } from "../elements/index.js";
import type { MarkdownComponents, MarkdownTagProps } from "../types.js";

/** A call-out a text may place: `<Callout heading="…">…</Callout>`. */
function Callout({ heading, children }: MarkdownTagProps): ReactElement {
  return (
    <Announcement
      criticality="information"
      heading={typeof heading === "string" ? heading : undefined}
    >
      {children}
    </Announcement>
  );
}

/** An interactive tag: a button that counts its clicks. */
function Counter({ label }: MarkdownTagProps): ReactElement {
  const [count, setCount] = useState(0);
  return (
    <Button onClick={() => setCount(count + 1)}>
      {typeof label === "string" ? label : "Clicks"}: {count}
    </Button>
  );
}

/** The design-system elements, and two tags a text may use. */
export const storyComponents: MarkdownComponents = {
  ...defaultComponents,
  Callout,
  Counter,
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
