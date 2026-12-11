import readGroup from "./readGroup.js";

/** One `local as exported` pair of a re-export list, with its module. */
type ReexportAlias = {
  /** The name before `as`: `default`, or a name the module exports. */
  readonly local: string;
  /** The name after `as`, under which the list exports it. */
  readonly exported: string;
  /** The module the list re-exports from, as written. */
  readonly specifier: string;
};

/** A re-export list: its names and the module they come from. */
const REEXPORT = /export\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;

/** One `local as exported` name of a list, type-only or not. */
const ALIAS = /^(?:type\s+)?([\w$]+)\s+as\s+([\w$]+)$/;

/**
 * List the `local as exported` pairs a source's re-export lists hold, in
 * order, each with the module it comes from; names re-exported as
 * themselves are left out.
 */
export default function listReexportAliases(
  source: string,
): readonly ReexportAlias[] {
  return [...source.matchAll(REEXPORT)].flatMap((reexport) =>
    readGroup(reexport, 1)
      .split(",")
      .flatMap((part) => {
        const alias = ALIAS.exec(part.trim());
        return alias === null
          ? []
          : [
              {
                local: readGroup(alias, 1),
                exported: readGroup(alias, 2),
                specifier: readGroup(reexport, 2),
              },
            ];
      }),
  );
}
