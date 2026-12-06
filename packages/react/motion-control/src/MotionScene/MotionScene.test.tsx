import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MotionProvider } from "../MotionProvider/index.js";
import { ADD, frames, PROFILE, REMOVE } from "../testing/fixtures.js";
import MotionScene from "./MotionScene.js";
import type { MotionSceneProps } from "./types.js";

const mount = (props: Partial<MotionSceneProps> = {}) =>
  render(
    <MotionScene
      scene={REMOVE}
      profile={PROFILE}
      autoPlay={false}
      lazy={false}
      {...props}
    >
      {frames}
    </MotionScene>,
  );
const figure = (): HTMLElement =>
  document.querySelector(".motion-figure") as HTMLElement;
const current = (): string | undefined =>
  document.querySelector<HTMLElement>("[data-current]")?.dataset.frame;
const text = (selector: string): string | null | undefined =>
  figure().querySelector(selector)?.textContent;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("MotionScene", () => {
  it("puts a figure on the page, named after the scene, with the title in a bar over the screen", () => {
    mount();
    expect(figure().id).toBe("remove");
    expect(figure().className).toBe("motion-figure mo-phone mo-title-above");
    expect(figure().firstElementChild?.className).toBe("mo-meta mo-top");
    expect(text(".mo-title")).toBe("Sliding a task away");
  });
  it("can put the title in the panel under the screen, and takes a class of the application's", () => {
    mount({ titlePlace: "below", className: "mine" });
    expect(figure().className).toBe("motion-figure mo-phone mine");
    expect(figure().querySelector(".mo-top")).toBeNull();
    expect(figure().querySelector("figcaption .mo-title")).not.toBeNull();
  });
  it("keeps every frame on the page and shows only the one in view", () => {
    mount();
    const all = Array.from(
      document.querySelectorAll<HTMLElement>("[data-frame]"),
    );
    expect(all.map((frame) => frame.dataset.frame)).toEqual([
      "list.rest",
      "list.other",
      "list.menu",
      "list.long",
      "list.removed",
      "list.typing",
      "list.added",
    ]);
    expect(current()).toBe("list.rest");
    // A frame the scene never shows takes no room: one set of frames serves many scenes.
    expect(
      all.filter((frame) => !frame.hidden).map((frame) => frame.dataset.frame),
    ).toEqual(["list.rest", "list.removed"]);
    expect(all.filter((frame) => !frame.hasAttribute("inert"))).toHaveLength(1);
  });
  it("names the frame in view and says the caption", () => {
    mount();
    expect(text(".mo-code")).toBe("L1");
    expect(text(".mo-name")).toBe("list.rest");
    expect(text(".mo-count")).toBe("01 / 03");
    expect(text(".mo-say")).toBe("Task 3 is selected.");
    expect(text(".mo-time")).toBe("0.0 s");
  });
  it("goes to the next and the previous frame from its controls", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next frame" }));
    expect(current()).toBe("list.removed");
    expect(text(".mo-say")).toBe("Removed, with the way back.");
    fireEvent.click(screen.getByRole("button", { name: "Previous frame" }));
    expect(current()).toBe("list.rest");
  });
  it("draws the symbol of the interaction over the frame, and marks what it presses", () => {
    mount();
    const bar = figure().querySelector(".mo-tl") as HTMLElement;
    bar.getBoundingClientRect = () =>
      ({ left: 0, width: 100 }) as unknown as DOMRect;
    // The slide is the middle step: a press at 40% of the bar lands in it.
    fireEvent.pointerDown(bar, { clientX: 40, buttons: 1 });
    expect(figure().querySelector(".mo-layer .mo-touch")).not.toBeNull();
    expect(text(".mo-pat")).toBe("Slide · all the way to the end");
    expect(
      document.querySelector("[data-current] .tasks-row.on[data-mo-active]"),
    ).not.toBeNull();
    // Leaving the step takes back what it did to the frame.
    fireEvent.click(screen.getByRole("button", { name: "Previous frame" }));
    expect(document.querySelector("[data-mo-active]")).toBeNull();
    expect(
      document.querySelector<HTMLElement>(".tasks-row.on")?.style.transform,
    ).toBe("");
  });
  it("goes through its speeds, and reads the time three ways", () => {
    mount({ speeds: [4] });
    const speed = figure().querySelector(".mo-speed") as HTMLElement;
    expect(speed.textContent).toBe("1×");
    fireEvent.click(speed);
    expect(speed.textContent).toBe("4×");
    const time = figure().querySelector(".mo-time") as HTMLElement;
    fireEvent.click(time);
    expect(time.title).toBe("Total");
  });
  it("hides what the application asked not to show", () => {
    mount({ show: { timeline: false, caption: { code: false } } });
    expect(figure().className).toContain("mo-no-code mo-no-timeline");
  });
  it("shows what a provider round it says when it says nothing itself, and keeps its own choice when it does", () => {
    const { rerender } = render(
      <MotionProvider show={{ timeline: false }}>
        <MotionScene scene={REMOVE} autoPlay={false} lazy={false}>
          {frames}
        </MotionScene>
      </MotionProvider>,
    );
    expect(figure().className).toContain("mo-no-timeline");
    rerender(
      <MotionProvider show={{ timeline: false }}>
        <MotionScene
          scene={REMOVE}
          autoPlay={false}
          lazy={false}
          show={{ caption: false }}
        >
          {frames}
        </MotionScene>
      </MotionProvider>,
    );
    expect(figure().className).toContain("mo-no-caption");
    expect(figure().className).not.toContain("mo-no-timeline");
  });
  it("hides what a forcing provider hides as well as what it hides itself, once each", () => {
    render(
      <MotionProvider force show={{ title: { menu: false }, timeline: false }}>
        <MotionScene
          scene={REMOVE}
          autoPlay={false}
          lazy={false}
          show={{ caption: false, timeline: false }}
        >
          {frames}
        </MotionScene>
      </MotionProvider>,
    );
    expect(figure().className).toBe(
      "motion-figure mo-phone mo-title-above mo-no-caption mo-no-timeline mo-no-menu",
    );
  });
  it("opens a menu behind three dots", () => {
    mount();
    const more = screen.getByRole("button", { name: "More" });
    fireEvent.click(more);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect((figure().querySelector(".mo-menu") as HTMLElement).hidden).toBe(
      false,
    );
  });
  it("turns playing again on and off from the menu, which stays open", () => {
    mount({ loop: false });
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    const loop = screen.getByRole("button", { name: "Loop" });
    expect(loop.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(loop);
    expect(loop.getAttribute("aria-pressed")).toBe("true");
    expect((figure().querySelector(".mo-menu") as HTMLElement).hidden).toBe(
      false,
    );
  });
  it("can show the keys as a strip of keystrokes over the line", () => {
    mount({ scene: ADD, keys: "letters" });
    const bar = figure().querySelector(".mo-tl") as HTMLElement;
    bar.getBoundingClientRect = () =>
      ({ left: 0, width: 100 }) as unknown as DOMRect;
    // The frame that types its words is the third of five steps.
    fireEvent.pointerDown(bar, { clientX: 36, buttons: 1 });
    expect(figure().querySelector(".mo-layer .mo-keys")).not.toBeNull();
    expect(figure().querySelector(".mo-layer .mo-typing")).toBeNull();
  });
  it("says when the step in view changes", () => {
    const onStep = vi.fn();
    mount({ onStep });
    fireEvent.click(screen.getByRole("button", { name: "Next frame" }));
    expect(onStep).toHaveBeenLastCalledWith(2);
  });
  it("plays, and for practice stops at a step that waits until the reader presses what it aims at", () => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    mount({ scene: ADD, practice: true });
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(figure().className).toContain("mo-awaiting");
    expect(text(".mo-pat")).toBe("Your turn · Tap");
    expect(screen.getByRole("button", { name: "Play" })).toBeDefined();
    fireEvent.click(
      document.querySelector("[data-current] .tasks-head") as HTMLElement,
    );
    expect(figure().className).toContain("mo-awaiting");
    fireEvent.click(
      document.querySelector("[data-current] .tasks-line input") as HTMLElement,
    );
    expect(figure().className).not.toContain("mo-awaiting");
    expect(screen.getByRole("button", { name: "Pause" })).toBeDefined();
  });
});
