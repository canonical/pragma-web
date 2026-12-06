import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createConfig } from "@canonical/storybook-config";

// The addon this package builds, loaded from its build output, so `build:package` runs before Storybook.
export default createConfig("react", {
  extraAddons: [
    resolve(dirname(fileURLToPath(import.meta.url)), "local-preset.cjs"),
  ],
});
