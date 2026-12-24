import showCode from "./showCode.js";

/** The prototypes a page may place, each by the name of its folder. */
type Prototype =
  | "DataViewsCards"
  | "DataViewsChart"
  | "DataViewsChartWithTable"
  | "RendererSwitch";

/** The line of a page's code that the prototypes' imports stand before. */
const AFTER_THE_ENTRIES = `import { html } from "lit";`;

/**
 * Spell the consumer code of a story that places a prototype: as `showCode`
 * spells it, with each prototype registered by importing its own folder, and
 * a comment saying so, since no entry of the package exports one. Story-only.
 *
 * @param prototypes - The prototypes the page places.
 * @param code - The page, as `showCode` takes it.
 * @returns The story's `parameters`, which set its "Show code" text.
 */
export default function showPrototypeCode(
  prototypes: readonly Prototype[],
  code: Parameters<typeof showCode>[0],
): ReturnType<typeof showCode> {
  const { source } = showCode(code).docs;
  const imports = prototypes.flatMap((name) => [
    `// A prototype in src/lib/elements/${name}: no entry of the package exports it.`,
    `import "./${name}/index.js";`,
  ]);
  return {
    docs: {
      source: {
        code: source.code.replace(
          AFTER_THE_ENTRIES,
          [...imports, AFTER_THE_ENTRIES].join("\n"),
        ),
      },
    },
  };
}
