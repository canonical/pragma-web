import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createConfig } from "@canonical/storybook-config";

// The server-backed stories declare their endpoints as the MSW addon's
// `parameters.msw.handlers`. The addon serves its Mock Service Worker script
// beside the preview and installs a story's handlers in a loader, before the
// story is first drawn, replacing the last story's.
export default createConfig("svelte", {
  extraAddons: [
    dirname(
      fileURLToPath(
        import.meta.resolve("@canonical/storybook-addon-msw/manager"),
      ),
    ),
  ],
});
