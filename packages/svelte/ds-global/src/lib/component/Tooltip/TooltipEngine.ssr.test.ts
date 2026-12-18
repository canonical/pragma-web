/* @canonical/generator-ds 0.17.1 */

import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Component from "./TooltipEngine.svelte";
import { children, trigger } from "./test.fixtures.svelte";
import type { TooltipEngineProps } from "./types.js";

describe("TooltipEngine SSR", () => {
  const baseProps = {
    trigger,
    children,
  } satisfies TooltipEngineProps;

  it("doesn't throw", () => {
    expect(() => {
      render(Component, { props: { ...baseProps } });
    }).not.toThrow();
  });

  it("omits the tooltip from server-rendered markup", () => {
    const page = render(Component, {
      props: { ...baseProps },
    });
    expect(page.container.querySelector("button")).not.toBeNull();
    expect(page.container.querySelector('[role="tooltip"]')).toBeNull();
  });
});
