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
  it("stands where the reader drags it, not where the scene last was, until the scene moves after the drag", () => {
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
    fireEvent.change(readBar(), { target: { value: "2000" } });
    fireEvent.pointerUp(window);
    rerender(<Scrubber time={2000} total={TOTAL} onSeek={onSeek} />);
    expect(readBar().value).toBe("2000");
    // Back at the start, as Go to start puts it, the bar follows the scene, not the old drag.
    rerender(<Scrubber time={0} total={TOTAL} onSeek={onSeek} />);
    expect(readBar().value).toBe("0");
  });
  it("shows a key's move until the scene moves", () => {
    const onSeek = vi.fn();
    const { rerender } = render(
      <Scrubber time={1000} total={TOTAL} onSeek={onSeek} />,
    );
    fireEvent.keyDown(readBar(), { key: "ArrowRight" });
    expect(readBar().value).toBe("1250");
    rerender(<Scrubber time={1250} total={TOTAL} onSeek={onSeek} />);
    rerender(<Scrubber time={1000} total={TOTAL} onSeek={onSeek} />);
    expect(readBar().value).toBe("1000");
  });
  it("lets go of a drag that ends or is cancelled off the bar", () => {
    const { rerender } = render(
      <Scrubber time={0} total={TOTAL} onSeek={vi.fn()} />,
    );
    fireEvent.pointerDown(readBar());
    fireEvent.change(readBar(), { target: { value: "900" } });
    fireEvent.pointerCancel(window);
    rerender(<Scrubber time={300} total={TOTAL} onSeek={vi.fn()} />);
    expect(readBar().value).toBe("300");
    fireEvent.pointerDown(readBar());
    rerender(<Scrubber time={600} total={TOTAL} onSeek={vi.fn()} />);
    expect(readBar().value).toBe("300");
    fireEvent.pointerUp(document.body);
    rerender(<Scrubber time={700} total={TOTAL} onSeek={vi.fn()} />);
    expect(readBar().value).toBe("700");
  });
});
