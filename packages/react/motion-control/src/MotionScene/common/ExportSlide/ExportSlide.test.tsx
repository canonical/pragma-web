import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { REMOVE } from "../../../testing/fixtures.js";
import ExportSlide from "./ExportSlide.js";
import type { SlideExport } from "./types.js";

afterEach(cleanup);

const field = (name: string): HTMLInputElement | HTMLSelectElement =>
  screen.getByLabelText(name);
const set = (name: string, value: string): void => {
  fireEvent.change(field(name), { target: { value } });
};

/** Mounts the form with an export that waits until the test lets it finish, or fail. */
const mount = () => {
  const asked: SlideExport[] = [];
  let progress: (done: number) => void = () => {};
  let finish: () => void = () => {};
  let fail: (reason: unknown) => void = () => {};
  const onClose = vi.fn();
  const onExport = vi.fn(
    (one: SlideExport, onProgress: (done: number) => void) => {
      asked.push(one);
      progress = onProgress;
      return new Promise<void>((resolve, reject) => {
        finish = resolve;
        fail = reject;
      });
    },
  );
  render(<ExportSlide scene={REMOVE} onClose={onClose} onExport={onExport} />);
  return {
    asked,
    onClose,
    progress: (done: number) => act(() => progress(done)),
    finish: () => act(async () => finish()),
    fail: (reason: unknown) => act(async () => fail(reason)),
  };
};
const exportIt = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
};

describe("ExportSlide", () => {
  it("asks for a 4K 16:10 video of the whole figure, titled as the scene, at its speed, by default", () => {
    const form = mount();
    expect(field("Size").value).toBe("4K 16:10");
    expect(field("Pictures a second").getAttribute("placeholder")).toBe("30");
    exportIt();
    expect(form.asked).toEqual([
      {
        slide: {
          width: 3840,
          height: 2400,
          mode: "framed",
          title: "Sliding a task away",
        },
        speed: 1,
        format: "mp4",
        fps: 30,
      },
    ]);
  });
  it("takes a size from the usual ones or typed in, and calls a typed one by no name", () => {
    const form = mount();
    set("Size", "1080p 16:9");
    expect([field("Width").value, field("Height").value]).toEqual([
      "1920",
      "1080",
    ]);
    set("Width", "1000");
    set("Height", "800");
    expect(field("Size").value).toBe("");
    set("Size", "");
    expect(field("Width").value).toBe("1000");
    exportIt();
    expect(form.asked.at(0)?.slide).toMatchObject({ width: 1000, height: 800 });
  });
  it("takes the screen alone, a caption, no title, a speed, a GIF, and pictures a second", () => {
    const form = mount();
    set("Shows", "bare");
    set("Title", "");
    set("Caption", "A slide removes it.");
    set("Speed", "2");
    set("File", "gif");
    expect(field("Pictures a second").getAttribute("placeholder")).toBe("10");
    exportIt();
    expect(form.asked.at(0)).toEqual({
      slide: {
        width: 3840,
        height: 2400,
        mode: "bare",
        caption: "A slide removes it.",
      },
      speed: 2,
      format: "gif",
      fps: 10,
    });
    cleanup();
    const typed = mount();
    set("Pictures a second", "24");
    exportIt();
    expect(typed.asked.at(0)?.fps).toBe(24);
  });
  it("says how far the recording is while it records, and closes once the file is handed over", async () => {
    const form = mount();
    exportIt();
    form.progress(0.42);
    expect(screen.getByRole("status").textContent).toBe("Recording · 42%");
    expect(
      (screen.getByRole("button", { name: "Export" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    await form.finish();
    expect(form.onClose).toHaveBeenCalledTimes(1);
  });
  it("says why when the scene cannot be recorded, and lets the reader try again", async () => {
    const form = mount();
    exportIt();
    await form.fail(
      new Error(
        "motion: this browser cannot encode an MP4 video of 3840 by 2400.",
      ),
    );
    expect(screen.getByRole("status").textContent).toBe(
      "motion: this browser cannot encode an MP4 video of 3840 by 2400.",
    );
    expect(form.onClose).not.toHaveBeenCalled();
    exportIt();
    await form.fail("broken");
    expect(screen.getByRole("status").textContent).toBe("broken");
  });
  it("closes without exporting when the reader cancels", () => {
    const form = mount();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(form.onClose).toHaveBeenCalledTimes(1);
    expect(form.asked).toEqual([]);
  });
});
