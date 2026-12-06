import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Scrubber from "./Scrubber.js";

afterEach(cleanup);

const TOTAL = 3005;
const readBar = (): HTMLInputElement =>
  screen.getByRole("slider", { name: "Moment" }) as HTMLInputElement;

describe("Scrubber", () => {
  it("stands at the scene's time, says it as a time, and reaches the very end", () => {
    const { rerender } = render(
      <Scrubber time={1200} total={TOTAL} onSeek={vi.fn()} className="mine" />,
    );
    expect(readBar().value).toBe("1200");
    expect(readBar().getAttribute("aria-valuetext")).toBe("1.2 s of 3.0 s");
    expect(readBar().className).toBe("ds motion-control-scrubber mine");
    rerender(<Scrubber time={TOTAL} total={TOTAL} onSeek={vi.fn()} />);
    expect(readBar().value).toBe(String(TOTAL));
  });
  it("moves a quarter of a second by arrow, a tenth of the scene by page, and to the ends by Home and End", () => {
    const onSeek = vi.fn();
    render(<Scrubber time={1000} total={TOTAL} onSeek={onSeek} />);
    for (const key of [
      "ArrowRight",
      "ArrowUp",
      "ArrowLeft",
      "ArrowDown",
      "PageUp",
      "PageDown",
      "End",
      "Home",
      "Tab",
    ]) {
      fireEvent.keyDown(readBar(), { key });
    }
    expect(onSeek.mock.calls.map(([time]) => time)).toEqual([
      1250,
      1500,
      1250,
      1000,
      1000 + TOTAL * 0.1,
      1000,
      TOTAL,
      0,
    ]);
  });
  it("never goes past the ends", () => {
    const onSeek = vi.fn();
    render(<Scrubber time={100} total={TOTAL} onSeek={onSeek} />);
    fireEvent.keyDown(readBar(), { key: "PageDown" });
    expect(onSeek).toHaveBeenLastCalledWith(0);
  });
  it("stands where the reader drags it, not where the scene last was, until the scene catches up", () => {
    const onSeek = vi.fn();
    const { rerender } = render(
      <Scrubber time={0} total={TOTAL} onSeek={onSeek} />,
    );
    fireEvent.pointerDown(readBar());
    fireEvent.change(readBar(), { target: { value: "900" } });
    expect(onSeek).toHaveBeenLastCalledWith(900);
    // The scene says where it was before the seek landed: the bar stays where the reader holds it.
    rerender(<Scrubber time={400} total={TOTAL} onSeek={onSeek} />);
    expect(readBar().value).toBe("900");
    fireEvent.change(readBar(), { target: { value: "1500" } });
    fireEvent.pointerUp(readBar());
    // Let go, it shows the scene's time once that has moved on from where the drag began.
    expect(readBar().value).toBe("400");
    rerender(<Scrubber time={1500} total={TOTAL} onSeek={onSeek} />);
    expect(readBar().value).toBe("1500");
  });
  it("shows a key's move until the scene catches up", () => {
    const onSeek = vi.fn();
    const { rerender } = render(
      <Scrubber time={1000} total={TOTAL} onSeek={onSeek} />,
    );
    fireEvent.keyDown(readBar(), { key: "ArrowRight" });
    expect(readBar().value).toBe("1250");
    rerender(<Scrubber time={1250} total={TOTAL} onSeek={onSeek} />);
    expect(readBar().value).toBe("1250");
  });
  it("lets go when a drag is cancelled or the bar loses focus", () => {
    const { rerender } = render(
      <Scrubber time={0} total={TOTAL} onSeek={vi.fn()} />,
    );
    fireEvent.blur(readBar());
    fireEvent.pointerDown(readBar());
    fireEvent.change(readBar(), { target: { value: "900" } });
    fireEvent.pointerCancel(readBar());
    rerender(<Scrubber time={300} total={TOTAL} onSeek={vi.fn()} />);
    expect(readBar().value).toBe("300");
    fireEvent.pointerDown(readBar());
    fireEvent.blur(readBar());
    rerender(<Scrubber time={600} total={TOTAL} onSeek={vi.fn()} />);
    expect(readBar().value).toBe("600");
  });
});
