# @canonical/styles-markdown

The stylesheets of the Markdown elements. `@canonical/markdown-react` and `@canonical/markdown-svelte` import
them, so an application that uses either one installs nothing more.

Each stylesheet has a path of its own, the component's:

```ts
import "@canonical/styles-markdown/elements/MarkdownTable/styles.css";
```

`@canonical/styles-markdown/index.css` holds them all. The rules read the tokens of `@canonical/styles`, which
the page loads.
