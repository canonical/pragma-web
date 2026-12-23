import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import widenRootProvider from "./widenRootProvider.js";

describe("widenRootProvider", () => {
  it("hands back the same provider", () => {
    const { provider } = createMachineProvider();
    expect(widenRootProvider(provider)).toBe(provider);
  });
});
