import { afterEach, describe, expect, it, vi } from "vitest";
import warmFixtures from "./warmFixtures.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("warmFixtures", () => {
  it("requests the server rendering of each named fixture once, in order", async () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    await warmFixtures("HydrationPhone", "HydrationAdoption");
    expect(fetchSpy.mock.calls.map(([url]) => url)).toEqual([
      "/__ssr/HydrationPhone",
      "/__ssr/HydrationAdoption",
    ]);
  });

  it("requests nothing when no fixture is named", async () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    await warmFixtures();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
