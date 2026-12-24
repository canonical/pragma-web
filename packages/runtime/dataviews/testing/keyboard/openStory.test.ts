// @vitest-environment jsdom
import type { Page } from "playwright/test";
import { afterEach, describe, expect, it, vi } from "vitest";
import openStory from "./openStory.js";

const { toBeAttached } = vi.hoisted(() => ({
  toBeAttached: vi.fn(async () => {}),
}));
vi.mock("playwright/test", () => ({ expect: () => ({ toBeAttached }) }));

type Preview = { readonly currentRender?: { readonly phase?: string } };

/** Set the preview Storybook publishes on the window, or remove it. */
const setPreview = (preview: Preview | undefined): void => {
  (
    window as { __STORYBOOK_PREVIEW__?: Preview | undefined }
  ).__STORYBOOK_PREVIEW__ = preview;
};

/** A page whose story plays, then stops in the phase given. */
const createPage = (last: string) => {
  const read: (string | null)[] = [];
  const page = {
    goto: vi.fn(async () => null),
    waitForFunction: vi.fn(
      async (
        readStopped: (phases: readonly string[]) => string | null,
        phases: readonly string[],
      ) => {
        read.push(readStopped(phases));
        setPreview({ currentRender: { phase: "playing" } });
        read.push(readStopped(phases));
        setPreview({ currentRender: { phase: last } });
        const phase = readStopped(phases);
        read.push(phase);
        return { jsonValue: async () => phase, dispose: async () => {} };
      },
    ),
    locator: vi.fn(() => ({ first: () => "the story" })),
  };
  return { page, read };
};

afterEach(() => {
  setPreview(undefined);
  toBeAttached.mockClear();
});

describe("openStory", () => {
  it("opens the story alone and waits for its play, then for its markup", async () => {
    const { page, read } = createPage("completed");
    await openStory(page as unknown as Page, "a-page--a-story");
    expect(page.goto).toHaveBeenCalledWith(
      "/iframe.html?id=a-page--a-story&viewMode=story",
    );
    expect(read).toEqual([null, null, "completed"]);
    expect(page.locator).toHaveBeenCalledWith("#storybook-root > *");
    expect(toBeAttached).toHaveBeenCalledTimes(1);
  });

  it("throws for a story that stops without rendering", async () => {
    const { page } = createPage("errored");
    await expect(
      openStory(page as unknown as Page, "a-page--a-story"),
    ).rejects.toThrow("story a-page--a-story stopped without rendering");
  });
});
