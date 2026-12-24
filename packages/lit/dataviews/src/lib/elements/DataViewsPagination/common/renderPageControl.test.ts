import { describe, expect, it, vi } from "vitest";
import { drawPage } from "../../../../../testing/index.js";
import renderPageControl from "./renderPageControl.js";

const base = { name: "next", icon: "chevron-right", label: "Next page" };

describe("renderPageControl", () => {
  it("is a link named by its icon where the page is reachable and has an address", () => {
    const link = drawPage(
      renderPageControl({
        ...base,
        destination: "/machines?page=2",
        reachable: true,
        onNavigate: vi.fn(),
      }),
    ).querySelector("a");

    expect(link?.getAttribute("href")).toBe("/machines?page=2");
    expect(link?.className).toBe("ds page-control next");
    expect(link?.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Next page",
    );
  });

  it("moves in place on a plain click of the link, and leaves a modified one to the browser", () => {
    const onNavigate = vi.fn();
    const link = drawPage(
      renderPageControl({
        ...base,
        destination: "/machines?page=2",
        reachable: true,
        onNavigate,
      }),
    ).querySelector("a");
    link?.addEventListener("click", (event) => event.preventDefault());

    const modified = new MouseEvent("click", {
      ctrlKey: true,
      cancelable: true,
    });
    link?.dispatchEvent(modified);
    expect(onNavigate).not.toHaveBeenCalled();

    link?.dispatchEvent(new MouseEvent("click", { cancelable: true }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it("is a disabled button where the page cannot be reached", () => {
    const button = drawPage(
      renderPageControl({
        ...base,
        destination: "/machines?page=2",
        reachable: false,
        onNavigate: vi.fn(),
      }),
    ).querySelector("button");

    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute("aria-label")).toBe("Next page");
    expect(button?.classList.contains("scripted")).toBe(false);
  });

  it("is a button that waits for scripts where nothing leads anywhere", () => {
    const onNavigate = vi.fn();
    const button = drawPage(
      renderPageControl({
        ...base,
        destination: null,
        reachable: true,
        onNavigate,
      }),
    ).querySelector("button");

    expect(button?.classList.contains("scripted")).toBe(true);
    button?.click();
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});
