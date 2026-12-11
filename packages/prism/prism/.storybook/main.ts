import { fileURLToPath } from "node:url";
import { createConfig } from "@canonical/storybook-config";
import { mergeConfig } from "vite";

// The contract ships its SDL in `schema/` without exporting it; the stories'
// fixture schema imports the file raw through this alias, as the tests do.
const contractSchema = fileURLToPath(
  new URL("../../schema", import.meta.resolve("@canonical/prism-contract")),
);

export default {
  ...createConfig("react"),
  viteFinal: (config) =>
    mergeConfig(config, {
      resolve: {
        alias: { "@canonical/prism-contract/schema": contractSchema },
      },
    }),
} satisfies ReturnType<typeof createConfig>;
