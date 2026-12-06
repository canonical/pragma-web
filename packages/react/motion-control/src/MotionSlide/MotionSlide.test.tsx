import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { frames, PROFILE, REMOVE } from "../testing/fixtures.js";
import MotionSlide from "./MotionSlide.js";
import type { MotionSlideProps } from "./types.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const mount = (props: Partial<MotionSlideProps> = {}) =>
  render(
    <MotionSlide
      scene={REMOVE}
      profile={PROFILE}
      autoPlay={false}
      lazy={false}
      {...props}
    >
      {frames}
    </MotionSlide>,
  );
const slide = (): HTMLElement =>
  document.querySelector(".mo-slide") as HTMLElement;
const figure = (): HTMLElement =>
  document.querySelector(".motion-figure") as HTMLElement;

describe("MotionSlide", () => {
  it("is a slide of 4K at 16:10 by default, measured in hundredths of its height, with the whole figure", () => {
    mount();
    expect(slide().className).toBe("mo-slide mo-slide-framed");
    expect(slide().style.width).toBe("3840px");
    expect(slide().style.height).toBe("2400px");
    expect(slide().style.getPropertyValue("--mo-slide-unit")).toBe("24px");
    expect(figure().className).toContain("mo-no-menu");
    expect(figure().className).toContain("mo-no-timeline");
    expect(figure().className).not.toContain("mo-no-title");
  });
  it("can be any size, show the screen alone, and carry a class and a style of the page's", () => {
    mount({
      width: 1920,
      height: 1080,
      mode: "bare",
      className: "deck",
      style: { background: "white" },
    });
    expect(slide().className).toBe("mo-slide mo-slide-bare deck");
    expect(slide().style.width).toBe("1920px");
    expect(slide().style.background).toBe("white");
    expect(figure().className).toContain("mo-no-title");
    expect(figure().className).toContain("mo-no-caption");
  });
  it("puts its title over the scene and its caption under it, and neither when not given", () => {
    mount({ title: "Moving a task", caption: "With the way back." });
    expect(document.querySelector(".mo-slide-title")?.textContent).toBe(
      "Moving a task",
    );
    expect(screen.getByText("With the way back.").className).toBe(
      "mo-slide-caption",
    );
    // The title stands before the stage, the caption after it.
    expect(Array.from(slide().children, (child) => child.className)).toEqual([
      "mo-slide-title",
      "mo-slide-stage",
      "mo-slide-caption",
    ]);
    cleanup();
    mount();
    expect(document.querySelector(".mo-slide-title")).toBeNull();
    expect(document.querySelector(".mo-slide-caption")).toBeNull();
  });
  it("scales the scene to fill the stage once it knows the scene's size", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(342);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(528);
    mount();
    const fit = document.querySelector(".mo-slide-fit") as HTMLElement;
    // 2400 high, less 12% of padding, is 2112: four times 528.
    expect(fit.style.transform).toBe("scale(4)");
  });
  it("leaves a scene whose size is not known yet as it is", () => {
    mount();
    const fit = document.querySelector(".mo-slide-fit") as HTMLElement;
    expect(fit.style.transform).toBe("scale(1)");
  });
});
