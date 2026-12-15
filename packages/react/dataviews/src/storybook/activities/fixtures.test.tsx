import { describe, expect, it } from "vitest";
import {
  activityCollection,
  activityLabels,
  activityMapping,
  activityRows,
} from "./fixtures.js";

describe("activity fixtures", () => {
  it("offers twenty-four activities, one every five hours, in runs of one reviewer", () => {
    expect(activityRows).toHaveLength(24);
    expect(activityRows[0]).toMatchObject({
      id: "activity-01",
      at: "2026-09-01T09:00:00.000Z",
      actor: "ana",
      actorName: "Ana Lima",
    });
    expect(activityRows[1]?.at).toBe("2026-09-01T14:00:00.000Z");
  });

  it("names the review log's fields, and each reviewer, for the root", () => {
    expect(activityLabels.fields.actor).toBe("Reviewer");
    expect(activityLabels.fields.kind).toBe("Activity");
    expect(activityLabels.options.actor.chen).toBe("Chen Wei");
  });

  it("maps a record's date, actor, kind and summary onto an event", () => {
    expect(activityMapping).toEqual({
      dateTime: "at",
      actorId: "actor",
      actorName: "actorName",
      eventType: "kind",
      description: "summary",
    });
    expect(activityCollection.schema.fields.map(({ field }) => field)).toEqual([
      "at",
      "actor",
      "actorName",
      "kind",
      "summary",
    ]);
  });
});
