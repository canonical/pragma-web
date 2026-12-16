import { afterEach, describe, expect, it, vi } from "vitest";
import "./Frame.js";

describe("desk-frame", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("keeps the artwork, notes and caption in the author's HTML", async () => {
    const frame = document.createElement("desk-frame");
    frame.id = "F 1";
    frame.href = "/board";
    frame.innerHTML =
      '<img alt="Board" width="360" height="626"><p slot="caption">At rest</p><ol slot="notes"><li>Choice</li></ol>';
    document.body.append(frame);
    await frame.updateComplete;
    const root = frame.shadowRoot;
    expect(root?.querySelector("figure")).toBeTruthy();
    expect(
      root?.querySelector('[part="reference"]')?.getAttribute("href"),
    ).toBe("#F%201");
    expect(root?.querySelector('[part="open"]')?.getAttribute("href")).toBe(
      "/board",
    );
    expect(
      root
        ?.querySelector<HTMLSlotElement>('slot[name="caption"]')
        ?.assignedElements()[0]?.textContent,
    ).toBe("At rest");
    expect(
      root
        ?.querySelector<HTMLSlotElement>('slot[name="notes"]')
        ?.assignedElements()[0],
    ).toBe(frame.lastElementChild);
    expect(
      root?.querySelector("figure")?.style.getPropertyValue("--frame-width"),
    ).toBe("360px");
    expect(
      root?.querySelector("figure")?.style.getPropertyValue("--frame-height"),
    ).toBe("626px");
    expect(frame.hasAttribute("data-landscape")).toBe(false);
  });

  it("uses the viewport dimensions, then allows a host override", async () => {
    const frame = document.createElement("desk-frame");
    frame.innerHTML =
      '<iframe title="Board" width="1120" height="434"></iframe>';
    document.body.append(frame);
    await frame.updateComplete;
    expect(frame.hasAttribute("data-landscape")).toBe(true);
    frame.width = 300;
    await frame.updateComplete;
    expect(frame.hasAttribute("data-landscape")).toBe(false);
    expect(frame.shadowRoot?.querySelector(".fixed")).toBeTruthy();
    expect(frame.querySelector("iframe")?.getAttribute("width")).toBe("1120");
  });

  it("scales a fixed drawing to fit without enlarging it or scaling the legend", async () => {
    let report: (entries: { contentRect: { width: number } }[]) => void =
      () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: typeof report) {
          report = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const frame = document.createElement("desk-frame");
    frame.innerHTML =
      '<iframe title="Board" width="1120" height="445"></iframe><span slot="caption">Board</span>';
    document.body.append(frame);
    await frame.updateComplete;
    const stage =
      frame.shadowRoot?.querySelector<HTMLElement>('[part="artwork"]');
    report([{ contentRect: { width: 560 } }]);
    expect(stage?.style.getPropertyValue("--frame-scale")).toBe("0.5");
    expect(
      stage?.contains(frame.shadowRoot?.querySelector("figcaption") ?? null),
    ).toBe(false);
    report([{ contentRect: { width: 1400 } }]);
    expect(stage?.style.getPropertyValue("--frame-scale")).toBe("1");
    frame.remove();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("responds to edits to the drawing size and a newly assigned caption", async () => {
    const frame = document.createElement("desk-frame");
    frame.innerHTML =
      '<img alt="Board" width="360" height="620"><span>Portrait</span>';
    document.body.append(frame);
    await frame.updateComplete;
    const caption = frame.shadowRoot?.querySelector("figcaption");
    expect(caption?.hidden).toBe(true);
    frame.querySelector("img")?.setAttribute("width", "1120");
    frame.querySelector("span")?.setAttribute("slot", "caption");
    await vi.waitFor(() => {
      expect(frame.hasAttribute("data-landscape")).toBe(true);
      expect(caption?.hidden).toBe(false);
    });
  });

  it("flows ordinary HTML at its natural height and does not invent an anchor", async () => {
    const frame = document.createElement("desk-frame");
    frame.height = 100;
    frame.width = -1;
    frame.textContent = "A written example";
    document.body.append(frame);
    await frame.updateComplete;
    expect(frame.shadowRoot?.querySelector(".fixed")).toBeNull();
    expect(frame.shadowRoot?.querySelector("figcaption")?.hidden).toBe(true);
    expect(frame.shadowRoot?.querySelector("a")).toBeNull();
    expect(frame.textContent).toBe("A written example");
  });
});
