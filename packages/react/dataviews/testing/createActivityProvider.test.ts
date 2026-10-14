import { describe, expect, it } from "vitest";
import {
  ACTIVITY_CAPABILITIES,
  ACTIVITY_PAGE,
  activities,
} from "./activities.js";
import createActivityProvider from "./createActivityProvider.js";

describe("createActivityProvider", () => {
  it("hands a provider over the activity collection and its own source", () => {
    const { provider, collection, source } = createActivityProvider({
      rows: ACTIVITY_PAGE,
    });
    expect(collection).toBe(activities);
    expect(provider.collection).toBe(activities);
    expect(source.source.capabilities).toEqual(ACTIVITY_CAPABILITIES);
  });

  it("answers only when a test drives it, when no rows are given", () => {
    const { source } = createActivityProvider();
    expect(() => source.readLatest()).toThrow();
  });
});
