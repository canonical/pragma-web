import type { Plugin } from "vite";
import { contract, core } from "../../heldCore.js";

/** The scenarios over the core this trial draws, not the one beside them. */
export const shareCore: Plugin = {
  name: "share-core",
  enforce: "pre",
  /**
   * The contract's branch keeps the selection elsewhere in the store, and its
   * stand-in source may leave out the `readDelivery` this core requires.
   */
  transform: (code, id) => {
    if (id.endsWith("testing/createManualSource.ts")) {
      return code.replace(
        /answer === undefined\s*\?\s*\{\}/,
        "answer === undefined ? { readDelivery: () => null }",
      );
    }
    return id.endsWith("runner/createScenarioStage.ts")
      ? code
          .replaceAll("store.visit.selection", "store.selection")
          .replace(
            "store.visit.state.get().selection",
            "store.selection.state.get()",
          )
      : null;
  },
  async resolveId(source, importer, options) {
    const beside = `${contract}runtime/dataviews/src/`;
    if (!importer?.startsWith(contract) || !source.startsWith(".")) {
      return null;
    }
    const found = await this.resolve(source, importer, {
      ...options,
      skipSelf: true,
    });
    return found?.id.startsWith(beside)
      ? { id: found.id.replace(beside, core) }
      : found;
  },
};
