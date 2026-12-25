import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawPage } from "../../testing/index.js";
import keepFrameInStep from "./keepFrameInStep.js";

/** A stand-in for the observer a DOM without a layout lacks. */
const disconnect = vi.fn();
const observe = vi.fn();

/** Give an element a size, which a DOM without a layout never has. */
const measure = (
  element: Element,
  sizes: Readonly<Record<string, number>>,
): void => {
  for (const [name, value] of Object.entries(sizes)) {
    Object.defineProperty(element, name, { configurable: true, value });
  }
};

const drawFrame = (width: number) => {
  const frame = document.createElement("iframe");
  drawPage(frame);
  const page = frame.contentDocument;
  if (page === null || frame.parentElement === null) {
    throw new Error("the frame has no document");
  }
  measure(frame.parentElement, { clientWidth: 468 });
  measure(frame, { clientWidth: 468 });
  measure(page.documentElement, { scrollWidth: width });
  page.documentElement.getBoundingClientRect = () =>
    ({ height: 93.25 }) as DOMRect;
  return { frame, page };
};

describe("keepFrameInStep", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = observe;
        disconnect = disconnect;
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    document.documentElement.className = "";
  });

  it("gives the frame its document's height, and its place's width", () => {
    const { frame, page } = drawFrame(468);
    keepFrameInStep(frame);
    expect(frame.style.blockSize).toBe("94px");
    expect(frame.style.inlineSize).toBe("100%");
    expect(page.body.style.inlineSize).toBe("468px");
  });

  it("widens the frame, not what is laid out in it, for wider content", () => {
    const { frame, page } = drawFrame(556);
    keepFrameInStep(frame);
    expect(frame.style.inlineSize).toBe("556px");
    expect(page.body.style.inlineSize).toBe("468px");
  });

  it("copies the page's class at once and as it changes, until the frame goes", async () => {
    const { frame, page } = drawFrame(468);
    document.documentElement.className = "light";
    keepFrameInStep(frame);
    expect(page.documentElement.className).toBe("light");

    document.documentElement.className = "dark";
    await vi.waitFor(() => expect(page.documentElement.className).toBe("dark"));

    frame.remove();
    document.documentElement.className = "light";
    await vi.waitFor(() => expect(disconnect).toHaveBeenCalled());
    expect(page.documentElement.className).toBe("dark");
  });
});
