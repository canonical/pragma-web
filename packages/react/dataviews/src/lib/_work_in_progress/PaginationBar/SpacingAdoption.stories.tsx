import { createMemoryLocation } from "@canonical/dataviews-core";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, type ReactElement, useState } from "react";
import { expect, waitFor } from "storybook/test";
import useMachineProvider from "../../../storybook/machines/useMachineProvider.js";
import Component from "./PaginationBar.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-control-inset": "3px",
};

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("div");
  probe.style.cssText = `display:block;position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const box = (element: Element) => element.getBoundingClientRect();

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

/** A first page with real destinations: Next and Last are links. */
function Bar({ label }: { readonly label: string }): ReactElement {
  const [location] = useState(() =>
    createMemoryLocation({ href: "/machines" }),
  );
  const provider = useMachineProvider({
    query: "page=1&size=5",
    location,
  });
  return <Component provider={provider} sizes={[5, 10, 25]} label={label} />;
}

const assertTier = async (section: HTMLElement) => {
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const bar = part(section, ".data-table-pagination-bar");

  // The bar's own gap separates its two groups, side by side and wrapped.
  for (const axis of ["columnGap", "rowGap"] as const)
    await expect(Number.parseFloat(getComputedStyle(bar)[axis])).toBeCloseTo(
      itemInline,
      1,
    );

  // The bar's groups and their parts are items of one row.
  for (const group of bar.querySelectorAll(
    ":scope > .sizing, :scope > .paging",
  ))
    await expect(
      Number.parseFloat(getComputedStyle(group).columnGap),
    ).toBeCloseTo(itemInline, 1);
  const paging = part(bar, ":scope > .paging");
  const parts = [...paging.children].filter((child) => box(child).width > 0);
  await expect(parts.length).toBeGreaterThan(1);
  for (const [index, current] of parts.entries()) {
    const previous = parts[index - 1];
    if (previous)
      await expect(box(current).left - box(previous).right).toBeCloseTo(
        itemInline,
        1,
      );
  }

  // In "Rows per page [select]" and "Page [input] of N", each label and its
  // control are items of one row.
  for (const group of bar.querySelectorAll<HTMLElement>(
    ":scope > .sizing > .page-size, :scope > .paging > .page",
  )) {
    await expect(
      Number.parseFloat(getComputedStyle(group).columnGap),
    ).toBeCloseTo(itemInline, 1);
    const items = [...group.children].filter((child) => box(child).width > 0);
    await expect(items.length).toBeGreaterThan(1);
    for (const [index, current] of items.entries()) {
      const previous = items[index - 1];
      if (previous)
        await expect(box(current).left - box(previous).right).toBeCloseTo(
          itemInline,
          1,
        );
    }
  }

  // A reachable page link is the icon-only square of the control seat, the
  // same box as the icon button an unreachable page gets.
  const link = part(bar, "a.page-control");
  const seat = resolve(link, "var(--ds-control-padding-block)");
  await expect(seat).toBeGreaterThan(0);
  const side =
    resolve(link, "var(--ds-typography-body-line-height)") + 2 * seat;
  await expect(box(link).width).toBeCloseTo(side, 1);
  await expect(box(link).height).toBeCloseTo(side, 1);
  const button = part(bar, "button.icon-button:disabled");
  await expect(box(button).width).toBeCloseTo(box(link).width, 1);
  await expect(box(button).height).toBeCloseTo(box(link).height, 1);
};

const meta = {
  title: "_work_in_progress/DataViews/PaginationBar/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The bar's groups and their parts sit one inline item gap apart, and a
 * reachable page link is the icon-only square of the control seat, matching
 * the icon button of an unreachable page. Each check then repeats with
 * distinct role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-bar-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <Bar label={`${tierLabels[tier]} pagination`} />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-bar-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    await waitFor(() =>
      expect(canvasElement.querySelectorAll("a.page-control").length).toBe(
        2 * tiers.length,
      ),
    );
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};

/**
 * In a narrow bar the two groups wrap, and the space between the rows follows
 * the inline item role, with a value no tier uses.
 */
export const Wrapped: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ padding: "1rem" }}>
      <section
        className="app"
        data-wrap
        style={
          {
            inlineSize: "420px",
            "--ds-spacing-item-inline": "11px",
          } as CSSProperties
        }
      >
        <Bar label="Wrapped pagination" />
      </section>
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const section = part(canvasElement, "[data-wrap]");
    await waitFor(() =>
      expect(section.querySelectorAll("a.page-control").length).toBe(2),
    );
    const bar = part(section, ".data-table-pagination-bar");
    const sizing = part(bar, ":scope > .sizing");
    const paging = part(bar, ":scope > .paging");
    await expect(box(paging).top).toBeGreaterThan(box(sizing).bottom - 1);
    await expect(box(paging).top - box(sizing).bottom).toBeCloseTo(11, 1);
    await expect(Number.parseFloat(getComputedStyle(bar).rowGap)).toBeCloseTo(
      11,
      1,
    );
  },
};
