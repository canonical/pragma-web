import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ADD, frames, PROFILE } from "../../testing/fixtures.js";
import TourExample from "./TourExample.js";

afterEach(cleanup);

const tour = (open: boolean, onClose = vi.fn()) =>
  render(
    <TourExample
      scene={ADD}
      profile={PROFILE}
      autoPlay={false}
      lazy={false}
      open={open}
      onClose={onClose}
    >
      {frames}
    </TourExample>,
  );

describe("TourExample", () => {
  it("holds nothing while it is closed", () => {
    tour(false);
    expect(document.querySelector("dialog.mo-tour")).not.toBeNull();
    expect(document.querySelector(".motion-figure")).toBeNull();
  });
  it("plays its clip when open, with the chapters beside it and the one in view marked", () => {
    tour(true);
    expect(document.querySelector(".motion-figure")?.id).toBe("add");
    const chapters = Array.from(
      document.querySelectorAll(".mo-tour-chapters li"),
    );
    expect(chapters.map((chapter) => chapter.textContent)).toEqual([
      "Start",
      "Write",
      "Done",
    ]);
    expect(chapters.at(0)?.getAttribute("aria-current")).toBe("step");
    fireEvent.click(
      screen.getByRole("button", { name: "Next frame", hidden: true }),
    );
    expect(chapters.at(1)?.getAttribute("aria-current")).toBe("step");
  });
  it("shows a key the clip presses large, beside the clip, while it is pressed", () => {
    tour(true);
    expect(document.querySelector(".mo-tour-key")).toBeNull();
    const bar = document.querySelector(".mo-tl") as HTMLElement;
    bar.getBoundingClientRect = () =>
      ({ left: 0, width: 100 }) as unknown as DOMRect;
    // The key is the fourth of five steps; a press late in the bar lands in it.
    fireEvent.pointerDown(bar, { clientX: 62, buttons: 1 });
    expect(document.querySelector(".mo-tour-key kbd")?.textContent).toBe(
      "Enter",
    );
  });
  it("is named after its clip, and closes from its button", () => {
    const onClose = vi.fn();
    tour(true, onClose);
    expect(document.querySelector("dialog")?.getAttribute("aria-label")).toBe(
      "Adding a task",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Close", hidden: true }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
