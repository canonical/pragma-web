import { fileURLToPath } from "node:url";

const at = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

/** The joined core's own branch, read from its source: this trial never builds it. */
export const core: string = at(
  "../../../../feat-dataviews-example-records/packages/runtime/dataviews/src/",
);

/** The packages beside it: the shared scenarios and the page driver. */
export const contract: string = at(
  "../../../../feat-dataviews-example-records/packages/",
);

export const coreAliases = [
  { find: /^@canonical\/dataviews-core$/, replacement: `${core}index.ts` },
  {
    find: /^@canonical\/dataviews-core\/(bindings|focus|indexeddb)$/,
    replacement: `${core}lib/$1/index.ts`,
  },
];
