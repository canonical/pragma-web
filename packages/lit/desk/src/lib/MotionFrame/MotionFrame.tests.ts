import type { Scene } from "@canonical/motion-control";
import { afterEach, describe, expect, it, vi } from "vitest";
import "../Gallery/Gallery.js";
import "./MotionFrame.js";

const scene: Scene = {
  id: "remove",
  title: "Remove a row",
  steps: [
    { frame: "before", say: "A row is visible." },
    { do: "slide", on: ".row", depth: "deep", to: "end" },
    { frame: "after", say: "Undo is available." },
  ],
};

function makeFrame() {
  const clip = document.createElement("desk-motion-frame");
  clip.innerHTML =
    '<div data-frame="before"><p class="row">Collect the birthday cake</p></div><div data-frame="after">Undo</div><span slot="caption">Compare states</span>';
  return clip;
}

describe("desk-motion-frame", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("starts paused, steps through a real scene and preserves position across gallery changes", async () => {
    const gallery = document.createElement("desk-gallery");
    const clip = makeFrame();
    clip.scene = scene;
    gallery.append(clip);
    document.body.append(gallery);
    await clip.updateComplete;
    const root = clip.shadowRoot;
    const player = root?.querySelector(".motion-figure");
    expect(player?.getAttribute("aria-label")).toBe("Remove a row");
    expect(root?.querySelector('[aria-label="Play"]')).toBeTruthy();
    expect(root?.querySelector(".mo-screen")?.textContent).toContain(
      "Collect the birthday cake",
    );
    root
      ?.querySelector<HTMLButtonElement>('[aria-label="Next frame"]')
      ?.click();
    expect(root?.querySelector(".mo-screen")?.textContent).toContain("Undo");
    gallery.layout = "wall";
    await gallery.updateComplete;
    expect(root?.querySelector(".motion-figure")).toBe(player);
    expect(root?.querySelector(".mo-screen")?.textContent).toContain("Undo");
    expect(clip.querySelector('[data-frame="before"]')?.textContent).toBe(
      "Collect the birthday cake",
    );
  });

  it("accepts a local JSON scene, cleans up and remounts on reconnect", async () => {
    const clip = makeFrame();
    const json = document.createElement("script");
    json.type = "application/json";
    json.textContent = JSON.stringify(scene);
    clip.append(json);
    document.body.append(clip);
    await clip.updateComplete;
    expect(clip.shadowRoot?.querySelectorAll(".motion-figure")).toHaveLength(1);
    clip.remove();
    expect(clip.shadowRoot?.querySelector(".motion-figure")).toBeNull();
    document.body.append(clip);
    await clip.updateComplete;
    expect(clip.shadowRoot?.querySelectorAll(".motion-figure")).toHaveLength(1);
  });

  it("isolates malformed JSON and lets a supplied scene and profile take precedence", async () => {
    const clip = makeFrame();
    const json = document.createElement("script");
    json.type = "application/json";
    json.textContent = '{"steps":';
    clip.append(json);
    document.body.append(clip);
    await clip.updateComplete;
    await clip.updateComplete;
    const root = clip.shadowRoot;
    expect(root?.querySelector('[role="status"]')?.textContent).toBeTruthy();
    clip.profile = { words: { play: "Abspielen" } };
    clip.scene = scene;
    await clip.updateComplete;
    await clip.updateComplete;
    expect(root?.querySelector('[role="status"]')).toBeNull();
    expect(root?.querySelector('[aria-label="Abspielen"]')).toBeTruthy();
    expect(root?.querySelector("slot")?.parentElement?.hidden).toBe(true);
  });

  it("uses only local artwork and leaves the sources visible when a frame is missing", async () => {
    const other = makeFrame();
    const clip = makeFrame();
    clip.querySelector('[data-frame="after"]')?.remove();
    clip.scene = scene;
    document.body.append(other, clip);
    await clip.updateComplete;
    await clip.updateComplete;
    expect(
      clip.shadowRoot?.querySelector('[role="status"]')?.textContent,
    ).toContain("after");
    expect(clip.shadowRoot?.querySelector(".motion-figure")).toBeNull();
    expect(clip.shadowRoot?.querySelector("slot")?.parentElement?.hidden).toBe(
      false,
    );
  });

  it("reports missing gesture targets and recovers when the drawing is edited", async () => {
    const clip = makeFrame();
    const row = clip.querySelector("p");
    row?.removeAttribute("class");
    clip.scene = scene;
    document.body.append(clip);
    await clip.updateComplete;
    await clip.updateComplete;
    const root = clip.shadowRoot;
    expect(root?.querySelector('[role="status"]')?.textContent).toContain(
      ".row",
    );
    row?.setAttribute("class", "row");
    await vi.waitFor(() => {
      expect(root?.querySelector('[role="status"]')).toBeNull();
      expect(root?.querySelectorAll(".motion-figure")).toHaveLength(1);
    });
  });

  it("keeps the active scene mounted while the author edits its legend", async () => {
    const clip = makeFrame();
    clip.scene = scene;
    document.body.append(clip);
    await clip.updateComplete;
    const player = clip.shadowRoot?.querySelector(".motion-figure");
    const notes = document.createElement("p");
    notes.slot = "notes";
    notes.textContent = "What happens next?";
    clip.append(notes);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await clip.updateComplete;
    expect(player).toBeTruthy();
    expect(clip.shadowRoot?.querySelector(".motion-figure")).toBe(player);
  });

  it("suspends playback off screen and respects a manual pause on return", async () => {
    let report: (entries: { isIntersecting: boolean }[]) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: typeof report) {
          report = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const clip = makeFrame();
    clip.autoplay = true;
    clip.scene = scene;
    document.body.append(clip);
    await clip.updateComplete;
    const button = clip.shadowRoot?.querySelector<HTMLButtonElement>(".mo-pp");
    expect(button?.getAttribute("aria-label")).toBe("Play");
    report([{ isIntersecting: true }]);
    expect(button?.getAttribute("aria-label")).toBe("Pause");
    report([{ isIntersecting: false }]);
    expect(button?.getAttribute("aria-label")).toBe("Play");
    report([{ isIntersecting: true }]);
    expect(button?.getAttribute("aria-label")).toBe("Pause");
    button?.click();
    report([{ isIntersecting: false }]);
    report([{ isIntersecting: true }]);
    expect(button?.getAttribute("aria-label")).toBe("Play");
    clip.remove();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("starts paused in reduced motion even when autoplay was requested", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal("IntersectionObserver", undefined);
    const clip = makeFrame();
    clip.scene = scene;
    clip.autoplay = true;
    document.body.append(clip);
    await clip.updateComplete;
    expect(clip.shadowRoot?.querySelector('[aria-label="Play"]')).toBeTruthy();
  });
});
