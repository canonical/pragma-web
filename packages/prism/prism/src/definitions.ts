/**
 * @canonical/prism/definitions — the Definitions lens, over the ontologies
 * the graph has loaded. It is apart from the package root because its
 * overview draws with React Flow: only a site that imports this entry
 * installs `@xyflow/react`, the package's optional peer dependency.
 *
 * @packageDocumentation
 */

export {
  type DefinitionsLensOptions,
  type DefinitionsLensRoutes,
  definitionsLens,
} from "./lib/Definitions/index.js";
