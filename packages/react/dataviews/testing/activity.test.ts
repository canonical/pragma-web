import { describe, expect, it } from "vitest";
import activity from "./activity.js";

describe("activity", () => {
  it("builds one activity on the given day, with its actor named", () => {
    expect(activity("a-1", 3, "jane", "approval")).toEqual({
      id: "a-1",
      at: "2024-06-03T09:00:00Z",
      actor: "jane",
      actorName: "Jane Doe",
      kind: "approval",
      summary: "approval a-1",
    });
    expect(activity("a-2", 4, "john").actorName).toBe("John Roe");
  });

  it("reads no kind as a comment", () => {
    expect(activity("a-3", 5).kind).toBe("comment");
  });
});
