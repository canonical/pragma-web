import { createRequestNavigation } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import { createMachineProvider } from "../../../testing/index.js";
import hasDestinations from "./hasDestinations.js";

describe("hasDestinations", () => {
  it("is true over an adapter with an href, and false over memory", () => {
    const { provider } = createMachineProvider({
      navigation: createRequestNavigation({ url: "/machines" }),
    });
    expect(hasDestinations(readProviderHost(provider))).toBe(true);
    expect(
      hasDestinations(readProviderHost(createMachineProvider().provider)),
    ).toBe(false);
  });
});
