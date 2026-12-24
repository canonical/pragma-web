import showConsumerCode from "../showConsumerCode.js";

/** The prototypes a sample may place, by the folder each stands in. */
const PROTOTYPES = {
  DataViewsCards: "pattern/DataViewsCards",
  DataViewsChart: "pattern/DataViewsChart",
  DataViewsChartWithTable: "pattern/DataViewsChartWithTable",
  RendererSwitch: "common/RendererSwitch",
} as const;

/** The line of a sample's script that imports from the package. */
const PACKAGE_IMPORT =
  /^ {2}import \{ (.*) \} from "@canonical\/dataviews-svelte";\n/m;

const isPrototype = (name: string): name is keyof typeof PROTOTYPES =>
  name in PROTOTYPES;

/**
 * Spell one story's code where it places a prototype: as `showConsumerCode`
 * spells it, with each prototype imported from the folder it stands in, and
 * a comment saying so, since no entry of the package exports one.
 *
 * @param prototypes - The prototypes the sample places.
 * @param code - The sample, as `showConsumerCode` takes it.
 * @returns The story's `parameters`, with the sample as its source.
 */
export default function showPrototypeCode(
  prototypes: readonly (keyof typeof PROTOTYPES)[],
  code: Parameters<typeof showConsumerCode>[0],
) {
  const shown = showConsumerCode({
    ...code,
    imports: [
      code.imports,
      ...prototypes.flatMap((name) => [
        `// A prototype in src/lib/${PROTOTYPES[name]}: no entry of the package exports it.`,
        `import { ${name} } from "./${name}/index.js";`,
      ]),
    ]
      .filter((line) => line !== undefined)
      .join("\n"),
  });
  const { source } = shown.docs;
  return {
    docs: {
      source: {
        ...source,
        // The package's own line names only what an entry exports.
        code: source.code.replace(PACKAGE_IMPORT, (_line, names: string) => {
          const exported = names
            .split(", ")
            .filter((name) => name !== "" && !isPrototype(name));
          return exported.length === 0
            ? ""
            : `  import { ${exported.join(", ")} } from "@canonical/dataviews-svelte";\n`;
        }),
      },
    },
  };
}
