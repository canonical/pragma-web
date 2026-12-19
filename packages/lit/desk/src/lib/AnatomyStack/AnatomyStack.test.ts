import { afterEach, expect, it, vi } from "vitest";
import "./AnatomyStack.js";
import { css, declarations, inline, inner, layout, own } from "./draw.js";
import { read } from "./read.js";

afterEach(() => document.body.replaceChildren());

const yaml = `node:
  uri: apps.component.desk_menu
  styles:
    layout.type: flex
  edges:
    - node:
        role: header
        edges:
          - node: { role: title }
            relation: { slotName: title, cardinality: "0..1" }
      relation: { cardinality: "1" }
    - switch:
        on: override
        cases:
          - uri: apps.component.desk_frame
          - uri: apps.component.desk_motion_frame
      relation: { slotName: default, cardinality: "1..*" }
`;

it("draws one nested part per node of a YAML anatomy", async () => {
  const el = document.createElement("desk-anatomy-stack");
  el.source = yaml;
  document.body.append(el);
  await vi.waitFor(() =>
    expect(el.shadowRoot?.querySelectorAll(".part")).toHaveLength(6),
  );
  const root = el.shadowRoot?.querySelector(".scene > .part");
  expect(root?.querySelector(".name")?.textContent).toContain("desk menu");
  expect(
    root?.querySelector(".part .part[data-optional] .slot")?.textContent,
  ).toBe("slot title");
  expect(root?.querySelector(".switch[data-many]")?.children).toHaveLength(2);
});

it("accepts JSON text and a parsed document, and reports a broken one", async () => {
  const document_ = {
    node: {
      role: "card",
      edges: [{ node: { role: "body" }, relation: { cardinality: "1" } }],
    },
  };
  expect(read(document_).parts[0].label).toBe("body");
  const el = document.createElement("desk-anatomy-stack");
  el.textContent = JSON.stringify(document_);
  document.body.append(el);
  await vi.waitFor(() =>
    expect(el.shadowRoot?.querySelectorAll(".part")).toHaveLength(2),
  );
  el.anatomy = { node: { edges: [] } };
  await vi.waitFor(() =>
    expect(el.shadowRoot?.querySelector("[role=alert]")?.textContent).toBe(
      "A node needs a role or a URI",
    ),
  );
});

it("opens flat, and the toggle eases the layers apart", async () => {
  const el = document.createElement("desk-anatomy-stack");
  el.anatomy = { node: { role: "card" } };
  el.explode = 1;
  document.body.append(el);
  await el.updateComplete;
  expect(el.view).toBe("2d");
  expect(Number(el.style.getPropertyValue("--e") || 0)).toBe(0);
  el.shadowRoot?.querySelector<HTMLButtonElement>(".view")?.click();
  expect(el.view).toBe("3d");
  await vi.waitFor(
    () => expect(Number(el.style.getPropertyValue("--e"))).toBeGreaterThan(0.9),
    { timeout: 3000 },
  );
  expect(Number(el.style.getPropertyValue("--x"))).toBeLessThan(0);
});

it("reads tokens as variables and lists as fallback chains", () => {
  expect(css("dimension.100")).toBe("var(--dimension-100)");
  expect(css(["spacing.gap.field.block", "dimension.100", "0.5rem"])).toBe(
    "var(--spacing-gap-field-block, var(--dimension-100, 0.5rem))",
  );
  expect(css("url(https://example.com/x.png)")).toBeUndefined();
});

it("draws only the general layout of a part", () => {
  const styles = {
    "layout.type": "inline-flex",
    "layout.direction": "column",
    "layout.position": "sticky",
    "spacing.gap": "dimension.100",
    "layout.flex.grow": 1,
    "appearance.background": "color.foreground.primary",
    "appearance.radius": "dimension.radius.full",
    "typography.font": "typography.heading.2",
    "spacing.internal.inline.start": "dimension.200",
    "appearance.background@hover": "color.foreground.primary.hover",
  };
  expect(declarations(styles, own)).toEqual({ "flex-grow": "1" });
  expect(declarations(styles, inner)).toEqual({
    display: "flex",
    "flex-wrap": "nowrap",
    "align-items": "stretch",
    "flex-direction": "column",
    "--grow": "0",
    gap: "max(var(--dimension-100), 0.25rem)",
  });
  expect(inline(styles)).toBe(true);
  expect(layout(styles)).toBe("flex ↓");
  expect(layout({ "layout.type": "grid" })).toBe("grid");
  const grid = (columns: string, rows?: string) =>
    layout({
      "layout.type": "grid",
      "layout.grid.columns": columns,
      "layout.grid.rows": rows,
    });
  expect(grid("subgrid")).toBe("subgrid");
  expect(grid("repeat(8, 1fr)")).toBe("grid · 8 cols");
  expect(grid("repeat(auto-fit, minmax(min(100%, 20rem), 1fr))")).toBe(
    "grid · auto-fit cols",
  );
  expect(grid("minmax(19rem, 24rem) minmax(28rem, 1fr)")).toBe("grid · 2 cols");
  expect(grid("minmax(0, 1fr)", "subgrid")).toBe("grid · 1 col · subgrid rows");
  expect(layout({})).toBe("");
});

it("marks inline and positioned parts and names each container's layout", async () => {
  const el = document.createElement("desk-anatomy-stack");
  el.anatomy = {
    node: {
      role: "toolbar",
      styles: { "layout.type": "flex", "layout.position": "sticky" },
      edges: [
        {
          node: { role: "button", styles: { "layout.type": "inline-flex" } },
          relation: { cardinality: "1..*" },
        },
      ],
    },
  };
  document.body.append(el);
  await el.updateComplete;
  const root = el.shadowRoot?.querySelector<HTMLElement>(".scene > .part");
  expect(root?.hasAttribute("data-inline")).toBe(false);
  expect(root?.querySelector(":scope > .name .layout")?.textContent).toBe(
    "flex →",
  );
  expect(root?.querySelector(":scope > .name .position")?.textContent).toBe(
    "sticky",
  );
  const button = root?.querySelector<HTMLElement>(".part");
  expect(root?.hasAttribute("data-lifted")).toBe(false);
  expect(button?.hasAttribute("data-inline")).toBe(true);
  expect(button?.querySelector(".layout")).toBeNull();
  expect(button?.style.background).toBe("");
});

it("zooms with the wheel and restores the size on double-click", async () => {
  const el = document.createElement("desk-anatomy-stack");
  el.anatomy = { node: { role: "card" } };
  document.body.append(el);
  await el.updateComplete;
  const canvas = el.shadowRoot?.querySelector(".canvas");
  const zoom = () => Number(el.style.getPropertyValue("--z") || 1);
  const wheel = new WheelEvent("wheel", { deltaY: -400, cancelable: true });
  canvas?.dispatchEvent(wheel);
  expect(wheel.defaultPrevented).toBe(true);
  await vi.waitFor(() => expect(zoom()).toBeGreaterThan(1.7), {
    timeout: 3000,
  });
  canvas?.dispatchEvent(new MouseEvent("dblclick"));
  await vi.waitFor(() => expect(zoom()).toBeCloseTo(1, 2), { timeout: 3000 });
  el.byScroll = true;
  const left = new WheelEvent("wheel", { deltaY: -400, cancelable: true });
  canvas?.dispatchEvent(left);
  expect(left.defaultPrevented).toBe(false);
});

it("lifts absolute and fixed parts, and leaves a sticky part level", async () => {
  const el = document.createElement("desk-anatomy-stack");
  const child = (role: string, position: string) => ({
    node: { role, styles: { "layout.position": position } },
    relation: { cardinality: "1" },
  });
  el.anatomy = {
    node: {
      role: "page",
      edges: [
        child("spinner", "absolute"),
        child("tooltip", "fixed"),
        child("header", "sticky"),
      ],
    },
  };
  document.body.append(el);
  await el.updateComplete;
  const lifted = Array.from(
    el.shadowRoot?.querySelectorAll(".part .part") ?? [],
    (part) => part.hasAttribute("data-lifted"),
  );
  expect(lifted).toEqual([true, true, false]);
});
