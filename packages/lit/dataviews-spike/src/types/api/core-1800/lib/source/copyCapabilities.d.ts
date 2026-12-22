import type { SourceCapabilities } from "./types.js";
/**
 * A frozen, prototype-free copy of a source's declaration, so it cannot
 * change under the binding after construction and every control reads the
 * same offer.
 */
export default function copyCapabilities(capabilities: SourceCapabilities): SourceCapabilities;
