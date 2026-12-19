# Code snippet

Import `@canonical/lit-desk/CodeSnippet` to register `desk-code-snippet`. Write the source as the element's text. Escape `<` and `&` as in any HTML.

```html
<desk-code-snippet filename="src/answer.ts">
export const answer: number = 42;
</desk-code-snippet>
```

The `filename` attribute adds a header with the name, and its extension names the language. The `language` attribute names it directly and wins. A copy button puts the source on the clipboard. It sits in the header, or without one appears on hover and keyboard focus. It is absent where the browser offers no clipboard, such as a page served over plain HTTP.

The `line-numbers` attribute numbers the lines in a gutter. The gutter stays in place while long lines scroll, and it is left out of selections and copies.

An authored `pre` block works too, as Markdown tools emit it. Its `language-*` class names the language.

```html
<desk-code-snippet>
  <pre><code class="language-ts">export const answer: number = 42;</code></pre>
</desk-code-snippet>
```

Before registration `@canonical/styles/desk.css` shows either form as a plain block. Set the `.code` property to supply the source from a script instead of from the element's text.

The source shows plain at once. Its grammar is requested the first time a snippet names it, and every snippet in that language shares the one request. An unknown language, or a grammar that fails to load, leaves the text plain.

| Grammar | Also answers to |
| --- | --- |
| `bash` | `sh`, `zsh` |
| `c`, `cpp` | `h`, `hpp`, `c++` |
| `css`, `graphql`, `java`, `json`, `sql` | `gql` |
| `diff` | `patch` |
| `dockerfile` | `docker` |
| `go` | `golang` |
| `ini` | `toml` |
| `javascript` | `js`, `jsx`, `mjs`, `cjs` |
| `markdown` | `md` |
| `python`, `ruby`, `rust` | `py`, `rb`, `rs` |
| `shell` (a console session) | `console` |
| `typescript` | `ts`, `tsx` |
| `xml` | `html`, `svg` |
| `yaml` | `yml` |

## Loading

With the package imports, each grammar is a dynamic import of `highlight.js/lib/languages/*`, which a bundler splits into its own chunk.

The classic bundles cannot import modules from disk. Copy the `dist/languages` folder beside `reading.js` or `desk.js`. The bundle adds one script from that folder per language in use.

## Colour

The kinds of token take the semantic text colours, which share one lightness in each colour scheme. Without a host stylesheet the same values apply as fallbacks.

| Token kinds | Colour |
| --- | --- |
| Comments, quotes, preprocessor lines | `--color-text-muted` |
| Keywords | `--color-text-link-visited` |
| Function, class and section names | `--color-text-link` |
| Strings, added lines | `--color-text-success` |
| Numbers, literals, symbols | `--color-text-warning` |
| Types, built-ins, attributes, properties, variables | `--color-text-branded` |
| Tag names, regular expressions, removed lines | `--color-text-error` |
