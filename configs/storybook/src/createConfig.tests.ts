import { describe, expect, it } from "vitest";
import createConfig from "./createConfig.js";

describe("createConfig", () => {
  it.each([
    ["react", "@storybook/react-vite"],
    ["svelte", "@storybook/svelte-vite"],
    ["sveltekit", "@storybook/sveltekit"],
    ["lit", "@storybook/web-components-vite"],
  ] as const)(
    "names the %s framework so its package name matches",
    (framework, name) => {
      expect(createConfig(framework).framework).toEqual({
        name: expect.stringContaining(name),
        options: {},
      });
    },
  );
});
