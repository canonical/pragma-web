import { describe, expect, it } from "vitest";
import createConfig, { defaultStorySorts } from "./createConfig.js";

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

  it("sorts the sidebar by the shared tier order by default", () => {
    expect(createConfig("react").storySorts).toBe(defaultStorySorts);
  });

  it("lets a project replace the sidebar order", () => {
    const storySorts = [{ order: ["Guides", "components"] }];
    expect(createConfig("svelte", { storySorts }).storySorts).toBe(storySorts);
  });

  it.each(["svelte", "sveltekit"] as const)(
    "registers no Svelte CSF addon for %s, which Storybook 11 builds in",
    (framework) => {
      expect(createConfig(framework).addons).not.toContainEqual(
        expect.stringContaining("addon-svelte-csf"),
      );
    },
  );
});
