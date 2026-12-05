import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import createIconRegistry from "./createIconRegistry.svelte.js";
import Probe from "./IconRegistryContextProbe.fixtures.svelte";

describe("iconRegistryContext", () => {
  it("reads back the registry a component provides", () => {
    const registry = createIconRegistry();
    const onread = vi.fn();
    render(Probe, { registry, onread });
    expect(onread).toHaveBeenCalledWith(registry);
  });

  it("reads undefined where no registry is provided", () => {
    const onread = vi.fn();
    render(Probe, { onread });
    expect(onread).toHaveBeenCalledWith(undefined);
  });
});
