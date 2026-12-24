import type { Page } from "playwright/test";
import { describe, expect, it, vi } from "vitest";
import locateStory from "./locateStory.js";

/** A page whose main frame holds these frames. */
const drawPage = (frames: readonly unknown[]) => {
  const locator = vi.fn(() => "the story's root");
  return {
    page: {
      locator,
      mainFrame: () => ({ childFrames: () => frames }),
    } as unknown as Page,
    locator,
  };
};

describe("locateStory", () => {
  it("locates the story's root in a page without frames", () => {
    const { page, locator } = drawPage([]);

    expect(locateStory(page)).toBe("the story's root");
    expect(locator).toHaveBeenCalledWith("#storybook-root");
  });

  it("locates the page of the frame a story draws a server's page in", () => {
    const framed = { locator: vi.fn(() => "the frame's page") };
    const { page, locator } = drawPage([framed]);

    expect(locateStory(page)).toBe("the frame's page");
    expect(framed.locator).toHaveBeenCalledWith("body");
    expect(locator).not.toHaveBeenCalled();
  });
});
