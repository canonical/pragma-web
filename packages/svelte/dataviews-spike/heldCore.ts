import { fileURLToPath } from "node:url";

const at = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

/** The core's own branch, read from its source: this trial never builds it. */
export const core: string = at(
  "../../../../feat-dataviews-held-answers/packages/runtime/dataviews/src/",
);

/** The shared scenarios and the page driver, from the contract's branch. */
export const contract: string = at(
  "../../../../feat-dataviews-core-contract/packages/",
);

export const coreAliases = [
  { find: /^@canonical\/dataviews-core$/, replacement: `${core}index.ts` },
  {
    find: /^@canonical\/dataviews-core\/(bindings|indexeddb)$/,
    replacement: `${core}lib/$1/index.ts`,
  },
];
