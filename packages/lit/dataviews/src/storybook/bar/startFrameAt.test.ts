import { afterEach, describe, expect, it } from "vitest";
import startFrameAt from "./startFrameAt.js";

describe("startFrameAt", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("puts the story's query in the frame's address, in place of another story's, beside the frame's own", () => {
    window.history.replaceState(null, "", "/iframe.html?id=one&status=failed");

    startFrameAt("memory__gte=8192");

    expect(window.location.search).toBe("?id=one&memory__gte=8192");
  });
});
