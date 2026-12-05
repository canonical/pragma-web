import * as matchers from "@testing-library/jest-dom/matchers";
import { cleanup } from "@testing-library/react";
import { afterEach, expect } from "vitest";

expect.extend(matchers as unknown as Parameters<typeof expect.extend>[0]);

// Cleanup the DOM after each test
afterEach(() => {
  cleanup();
});

class ResizeObserverMock {
  observe = vitest.fn();
  unobserve = vitest.fn();
  disconnect = vitest.fn();
}

global.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;

// jsdom loads no component stylesheet and hides every `[popover]` element
// that is not open, with no Popover API to open one. These rules stand in for
// the tooltip stylesheet's: the tooltip stays laid out, and `aria-hidden`
// decides whether it is visible.
const tooltipStyles = document.createElement("style");
tooltipStyles.textContent = `
  .ds.tooltip { display: inline-block; }
  .ds.tooltip[aria-hidden="true"] { visibility: hidden; }
`;
document.head.append(tooltipStyles);
