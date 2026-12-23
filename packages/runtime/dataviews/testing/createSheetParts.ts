import { createCollection } from "../src/lib/collection/index.js";
import type { KeyPress } from "../src/lib/keyboard/index.js";
import { resolveLabels } from "../src/lib/labels/index.js";
import { resolveMessages } from "../src/lib/messages/index.js";
import {
  createMemoryNavigation,
  createRequestNavigation,
} from "../src/lib/navigation/index.js";
import { createDataViewsProvider } from "../src/lib/provider/index.js";
import { createQueryBar } from "../src/lib/queryBar/index.js";
import createQueryBarSheet from "../src/lib/queryBarSheet/createQueryBarSheet.js";
import type { SheetWalk } from "../src/lib/queryBarSheet/types.js";
import type { SourceRefusal } from "../src/lib/result/index.js";
import { declareCapabilities } from "../src/lib/source/index.js";
import buildCountedPage from "./buildCountedPage.js";
import createManualSource from "./createManualSource.js";
import readId from "./readId.js";
import type { SheetPartsConfig } from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "ready"] },
    { field: "pool", kind: "choices" },
    { field: "name", kind: "text" },
    { field: "cores", kind: "number" },
    { field: "owner", kind: "presence" },
    { field: "built", kind: "date" },
  ],
});

/**
 * The sheet of a narrow query bar over its bar at a query, and the source to
 * answer by hand.
 *
 * @param params - The query the page opens at.
 * @param config - What the source refuses, and when it answers.
 * @returns The sheet and its bar, what they said, and how to read and drive
 * "Add filter".
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSheetParts(
  params = "",
  { refuse, isManual = false, isObserved = true }: SheetPartsConfig = {},
) {
  const manual = createManualSource<{ readonly id: string }>({
    capabilities: {
      ...declareCapabilities(machines, {
        filter: {
          status: ["isAny", "isNone"],
          pool: ["isAny"],
          name: ["contains"],
          cores: ["gte", "lte"],
          owner: ["isSet"],
          built: ["gte"],
        },
        facets: ["pool"],
        counts: { pageable: "exact", matched: "exact" },
      }),
      search: { fields: ["name"] },
    },
    ...(isManual ? {} : { answer: () => buildCountedPage(2) }),
    listRefusals: ({ slice }): readonly SourceRefusal[] => {
      const reason = refuse?.(slice.filter) ?? null;
      return reason === null
        ? []
        : [
            {
              part: "filter",
              code: "unsupported-combination",
              field: null,
              operator: null,
              reason,
            },
          ];
    },
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source: manual.source,
    navigation: isObserved
      ? createMemoryNavigation({ params })
      : createRequestNavigation({ url: `/m?${params}` }),
    facets: ["pool"],
  });
  if (isObserved) provider.observe();
  const said: string[] = [];
  const context = {
    provider,
    messages: resolveMessages({}),
    names: resolveLabels(machines, {}),
    announcer: { announce: (text: string) => void said.push(text) },
  };
  const bar = createQueryBar(context);
  const sheet = createQueryBarSheet(context, { bar });
  const stop = isObserved ? sheet.observe() : () => {};
  if (isObserved) sheet.setOpen(true);
  const read = sheet.state.get;
  /** The step, where it has a list. */
  const readList = (): Extract<SheetWalk, { readonly kind: "list" }> => {
    const { walk } = read();
    if (walk.step === "closed" || walk.kind !== "list") {
      throw new Error("the step has no list");
    }
    return walk;
  };
  /** The step, where a value is typed. */
  const readInput = (): Extract<SheetWalk, { readonly kind: "input" }> => {
    const { walk } = read();
    if (walk.step === "closed" || walk.kind !== "input") {
      throw new Error("the step has no input");
    }
    return walk;
  };
  /** Choose an option by its label. */
  const choose = (label: string): void => {
    const option = readList().options.find((one) => one.label === label);
    if (option === undefined) throw new Error(`no option "${label}"`);
    sheet.choose(option.id);
  };
  return {
    bar,
    sheet,
    stop,
    said,
    manual,
    group: provider.store.query,
    read,
    readList,
    readInput,
    choose,
    /** Start "Add filter" and choose these, a step each. */
    walkTo: (...labels: readonly string[]): void => {
      sheet.startWalk();
      labels.forEach(choose);
    },
    /** Press a key where the focus is: on the tab stop, or in the input. */
    press: (key: string, more: Partial<KeyPress> = {}): boolean => {
      const { walk } = read();
      const at =
        walk.step !== "closed" && walk.kind === "list" ? walk.tabStop : walk.id;
      return sheet.press(at, {
        key,
        shift: false,
        modified: false,
        composing: false,
        caret: null,
        ...more,
      });
    },
    listFilter: () =>
      provider.store.query.state
        .get()
        .slice.filter.map(({ field, operator, operands }) =>
          [field, operator, ...operands].join(" "),
        ),
  };
}
