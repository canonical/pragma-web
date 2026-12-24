# @canonical/dataviews-svelte

The types of the Svelte 5 bindings for `@canonical/dataviews-core`. They are declared before the components are written, so that the interface can be judged and compiled against. Nothing here runs: the package is private and has no build.

- `src/lib` holds the types. Each component has a declaration, `<Name>.svelte.d.ts`, where its `<Name>.svelte` will stand.
- `src/examples` holds what the types accept, and in `RefusedCells.svelte` and `refused.test-d.ts` what they refuse.
- `src/testing/integration` holds the tests, and `testing` what they read.

| Entry | Holds |
| --- | --- |
| `.` | The root, its parts, `createColumns` and what reads the root |
| `./virtualization` | `virtualizeRows` |
| `./kit` | The adapters for SvelteKit 3, an optional peer that no other entry needs |

## Checks

- `bun run check` formats, and compiles the types and every example: the accepted ones compile, and each refused one fails without its `@ts-expect-error`.
- `bun run test` holds each entry to its approved list of names, every public name to its `@experimental` tag, and every story of this package's Storybook to one of React's, by its id. The tag of the ten components is not read yet: the core's reader takes no declaration file.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook, which has no story until the first component is drawn.

`webarchitect package-svelte` is not part of `check` yet. It fails on `package-structure` alone: `package.json` has no `module`, `types` or `files` and no `build` script, and its root entry has no `import` and `svelte` conditions, with `types` outside `./dist`. A build of declarations alone would emit modules that cannot be loaded, so these arrive with the first component, and `check:webarchitect` with them.

SvelteKit 3 is not installed here: the types of `./kit` are checked against the core only.
