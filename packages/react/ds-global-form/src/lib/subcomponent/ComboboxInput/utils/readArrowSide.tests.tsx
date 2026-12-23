import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import readArrowSide from "./readArrowSide.js";

describe("readArrowSide", () => {
  it.each([
    ["ltr", "ArrowLeft", "start"],
    ["ltr", "ArrowRight", "end"],
    ["rtl", "ArrowLeft", "end"],
    ["rtl", "ArrowRight", "start"],
    ["ltr", "ArrowUp", null],
    ["ltr", "Home", null],
  ])("reads in %s text that %s goes to: %s", (dir, key, expected) => {
    const sides: (string | null)[] = [];
    render(
      <div dir={dir}>
        <input onKeyDown={(event) => sides.push(readArrowSide(event))} />
      </div>,
    );
    fireEvent.keyDown(screen.getByRole("textbox"), { key });
    expect(sides).toEqual([expected]);
  });
});
