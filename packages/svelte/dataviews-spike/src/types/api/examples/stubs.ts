/** What `KitPage` imports from the core and from SvelteKit, not built here. */
import type { SourceCapabilities } from "@canonical/dataviews-core";
import type { CreateLoadedSource } from "../coreAdditions.js";

export declare const createLoadedSource: CreateLoadedSource;
export declare const refreshAll: () => Promise<void>;
export declare const capabilities: SourceCapabilities;
