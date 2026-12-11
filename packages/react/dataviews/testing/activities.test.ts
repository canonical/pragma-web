import { describe, expect, it } from "vitest";
import {
  ACTIVITY_CAPABILITIES,
  ACTIVITY_MAPPING,
  ACTIVITY_PAGE,
  activities,
} from "./activities.js";
import activity from "./activity.js";
import createActivityProvider from "./createActivityProvider.js";

describe("activity fixtures", () => {
  it("offers five activities oldest first, two runs of Jane's then John's", () => {
    expect(ACTIVITY_PAGE.map(({ id }) => id)).toEqual([
      "a-1",
      "a-2",
      "a-3",
      "a-4",
      "a-5",
    ]);
    expect(ACTIVITY_PAGE.map(({ actor }) => actor)).toEqual([
      "jane",
      "jane",
      "jane",
      "john",
      "john",
    ]);
  });

  it("maps a record's date, actor, kind and summary onto an event", () => {
    expect(ACTIVITY_MAPPING).toEqual({
      dateTime: "at",
      actorId: "actor",
      actorName: "actorName",
      eventType: "kind",
      description: "summary",
    });
  });

  it("declares the facets and ordering its source answers", () => {
    expect(ACTIVITY_CAPABILITIES.facets).toEqual(["actor", "kind"]);
    expect(ACTIVITY_CAPABILITIES.sort.fields).toEqual(["at"]);
  });

  it("hands a provider over the activity collection and the source behind it", () => {
    const { provider, collection, source } = createActivityProvider({
      rows: ACTIVITY_PAGE,
    });
    expect(collection).toBe(activities);
    expect(provider.collection).toBe(activities);
    expect(source.source.capabilities).toEqual(ACTIVITY_CAPABILITIES);
  });
});
