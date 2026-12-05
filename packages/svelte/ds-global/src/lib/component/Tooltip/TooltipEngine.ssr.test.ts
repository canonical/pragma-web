import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import TooltipEngine from "./TooltipEngine.svelte";
import {
  message,
  messageText,
  target,
  targetText,
} from "./test.fixtures.svelte";

/**
 * The server-rendered floor. The message is rendered beside its target as a
 * manual popover, so without JavaScript the stylesheet can open it on hover
 * or focus, and anchor positioning can tether it to the target.
 */
describe("TooltipEngine SSR", () => {
  it("renders to static HTML without throwing", () => {
    expect(() =>
      render(TooltipEngine, { props: { children: target, message } }),
    ).not.toThrow();
  });

  it("emits the target and the message as a popover it describes", () => {
    const page = render(TooltipEngine, {
      props: { children: target, message },
    });
    const area = page.container.querySelector(".ds.tooltip-area");
    const tooltip = page.container.querySelector("[role='tooltip']");
    expect(area?.hasAttribute("data-hydrated")).toBe(false);
    expect(area?.textContent).toContain(targetText);
    expect(tooltip?.textContent).toBe(messageText);
    expect(tooltip?.getAttribute("popover")).toBe("manual");
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
    expect(tooltip?.className).toBe("ds tooltip contrasted block-start");
    expect(
      page.container.querySelector(".target")?.getAttribute("aria-describedby"),
    ).toBe(tooltip?.id);
  });

  it("matches the React markup of the area and target", () => {
    const page = render(TooltipEngine, {
      props: {
        children: target,
        message,
        class: "area",
        targetElementId: "target-id",
        targetElementClass: "extra",
      },
    });
    const areaElement = page.container.querySelector(".ds.tooltip-area");
    const targetSpan = areaElement?.firstElementChild;
    expect(areaElement?.className).toBe("ds tooltip-area area");
    expect(targetSpan?.className).toBe("target extra");
    expect(targetSpan?.id).toBe("target-id");
    expect(targetSpan?.innerHTML.replace(/<!--[^>]*-->/g, "")).toBe(
      `<span>${targetText}</span>`,
    );
  });
});
