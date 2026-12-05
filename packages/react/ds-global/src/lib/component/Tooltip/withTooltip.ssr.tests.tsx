import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { withTooltip } from "./index.js";

const Trigger = () => <span>Target</span>;

/**
 * The server-rendered floor. The message is rendered beside its target as a
 * closed manual popover, so without JavaScript the stylesheet can open it on
 * hover or focus, and anchor positioning can tether it to the target.
 */
describe("withTooltip (SSR)", () => {
  it("renders to static HTML without throwing", () => {
    const Tooltipped = withTooltip(Trigger, "Helpful message");
    expect(() => renderToString(<Tooltipped />)).not.toThrow();
  });

  it("emits the target and the message as a popover it describes", () => {
    const Tooltipped = withTooltip(Trigger, "Helpful message");
    const html = renderToString(<Tooltipped />);

    expect(html).toContain("ds tooltip-area");
    expect(html).not.toContain("data-hydrated");
    expect(html).toContain("Target");
    expect(html).toContain("Helpful message");
    expect(html).toContain('popover="manual"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/class="ds tooltip contrasted block-start"/);
    expect(html).toContain("--tooltip-distance:16px");
    expect(html).toContain(
      "--tooltip-position-try-fallbacks:--tooltip-placement-block-end, --tooltip-placement-inline-start, --tooltip-placement-inline-end",
    );
    const id = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(html).toContain(`id="${id}"`);
  });
});
