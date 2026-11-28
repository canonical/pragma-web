import type { Persistor } from "../src/lib/presentation/index.js";

/**
 * Create a persistor that answers as a test says: every call not
 * overridden reads nothing, saves, clears and hears nobody.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createStandInPersistor(
  overrides: Partial<Persistor> = {},
): Persistor {
  return {
    readPresentation: async () => ({}),
    patchPresentation: async () => ({ status: "saved" }),
    clearPresentation: async () => ({ status: "saved" }),
    subscribe: () => () => {},
    ...overrides,
  };
}
