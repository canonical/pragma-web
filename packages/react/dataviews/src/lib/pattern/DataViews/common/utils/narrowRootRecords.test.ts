import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import narrowRootRecords from "./narrowRootRecords.js";

describe("narrowRootRecords", () => {
  it("hands back the root's own provider", () => {
    const { provider } = createMachineProvider();
    expect(narrowRootRecords(provider)).toBe(provider);
  });
});
