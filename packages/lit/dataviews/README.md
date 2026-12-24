# @canonical/dataviews-lit

The types of the Lit bindings for `@canonical/dataviews-core`. They are declared before the elements are written, so that the interface can be judged and compiled against. Nothing here runs: the package is private and has no build.

- `src/lib` holds the types. What a template cannot check, and the element therefore refuses when it runs, is said on each property.
- `src/examples` holds what the types accept, and in `refused.test-d.ts` what they refuse. `unregistered/tags.ts` is checked in a program of its own, which holds the root and no element's entry: a tag is typed only once its entry is imported.
- `src/testing/integration` holds the tests, and `testing` what they read.

| Entry | Holds |
| --- | --- |
| `.` | `createColumns`, the controllers, `observe` and every type; it registers no element and types no tag |
| `./<Name>` | One element: importing it registers the tag and types it, and its default export is the class |
| `./server` | `connectDataViews`, which needs the optional peer `@lit-labs/ssr` |
| `./virtualization` | `virtualizeRows` |

## Checks

- `bun run check` formats, and compiles the types and every example: the accepted ones compile, and each refused one fails without its `@ts-expect-error`.
- `bun run test` holds each entry to its approved list of names, every public name to its `@experimental` tag, and every story of this package's Storybook to one of React's, by its id.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook, which has no story until the first element is drawn.

`webarchitect library` is not part of `check` yet. It fails on `package-structure` alone: `package.json` has no `module`, `types` or `files`, and no `build` script. A build of declarations alone would emit modules that cannot be loaded, so the four arrive with the first element, and `check:webarchitect` with them.
