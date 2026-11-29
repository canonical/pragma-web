import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { SideNavigation } from "./index.js";
import type { SideNavigationProps } from "./types.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-group": "13px",
  "--ds-spacing-mark": "11px",
  "--ds-spacing-inset-surface-compact-inline": "7px",
  "--ds-spacing-control-inset": "3px",
  "--ds-spacing-inset-surface-compact-block": "5px",
  "--ds-spacing-inset-surface-major-inline": "21px",
};

const fixture: Pick<
  SideNavigationProps,
  "root" | "footerRoot" | "contextSwitcher"
> = {
  root: {
    key: "root",
    items: [
      {
        key: "workspace",
        label: "Workspace",
        items: [
          {
            key: "overview",
            url: "#overview",
            label: "Overview",
            icon: "folder",
          },
          { key: "resources", url: "#resources", label: "Resources" },
        ],
      },
      {
        key: "settings",
        label: "Settings",
        items: [
          { key: "general", url: "#general", label: "General", icon: "folder" },
        ],
      },
    ],
  },
  footerRoot: {
    key: "footer",
    items: [
      { label: "Help", icon: "folder", control: "button" },
      {
        label: "Account",
        icon: "folder",
        items: [{ url: "#profile", label: "Profile" }],
      },
    ],
  },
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

const find = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

const px = (value: string) => Number.parseFloat(value);

/** The panel owns its block-end inset; the footer carries none. */
const assertBlockEnd = async (nav: HTMLElement) => {
  const inset = resolve(nav, "var(--ds-spacing-inset-surface-compact-block)");
  const footer = find(nav, ":scope > .side-navigation-footer");
  await expect(px(getComputedStyle(nav).paddingBlockEnd)).toBeCloseTo(inset, 1);
  await expect(px(getComputedStyle(footer).paddingBlockEnd)).toBe(0);
  await expect(box(nav).bottom - box(footer).bottom).toBeCloseTo(inset, 1);
};

/** A focused skip link seats its text and sits in from the panel gutter. */
const assertSkipLink = async (nav: HTMLElement) => {
  const link = find(nav, ":scope > .skip-link");
  link.focus();
  try {
    const style = getComputedStyle(link);
    const gutter = resolve(nav, "var(--sidenav-surface-inset-inline)");
    const seat = resolve(link, "var(--ds-control-padding-block)");
    await expect(seat).toBeGreaterThan(0);
    await expect(px(style.paddingInlineStart)).toBeCloseTo(gutter, 1);
    await expect(px(style.paddingInlineEnd)).toBeCloseTo(gutter, 1);
    await expect(px(style.paddingBlockStart)).toBeCloseTo(seat, 1);
    await expect(px(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
  } finally {
    link.blur();
  }
};

const regions = (nav: Element) =>
  [...nav.children].filter(
    (node) =>
      node.matches(
        ".side-navigation-header,.side-navigation-context-switcher,.side-navigation-content,.side-navigation-footer",
      ) && box(node).height > 0,
  );

/** Expanded panel: region gaps, group gaps and the title-to-toggle gap. */
const assertExpanded = async (section: HTMLElement) => {
  const nav = find(section, '.side-navigation[data-expanded="true"]');
  const group = resolve(nav, "var(--ds-spacing-group)");
  const mark = resolve(nav, "var(--ds-spacing-mark)");
  const gutter = resolve(nav, "var(--ds-spacing-inset-surface-major-inline)");

  const parts = regions(nav);
  await expect(parts).toHaveLength(4);
  for (let index = 1; index < parts.length; index += 1)
    await expect(
      box(parts[index]).top - box(parts[index - 1]).bottom,
    ).toBeCloseTo(group, 1);
  for (const part of parts)
    for (const side of ["paddingInlineStart", "paddingInlineEnd"] as const)
      await expect(Number.parseFloat(getComputedStyle(part)[side])).toBeCloseTo(
        gutter,
        1,
      );

  const groups = [...nav.querySelectorAll(".side-navigation-group")];
  await expect(groups).toHaveLength(2);
  await expect(box(groups[1]).top - box(groups[0]).bottom).toBeCloseTo(
    group,
    1,
  );
  // Each group header starts at its group's edge; only the gap separates.
  for (const header of nav.querySelectorAll(".side-navigation-group-header"))
    await expect(
      Number.parseFloat(getComputedStyle(header).paddingBlockStart),
    ).toBe(0);
  await expect(
    box(find(groups[0], ".side-navigation-group-header")).top,
  ).toBeCloseTo(box(groups[0]).top, 1);

  const header = find(nav, ".side-navigation-header");
  await expect(
    Number.parseFloat(getComputedStyle(header).columnGap),
  ).toBeCloseTo(mark, 1);
  await assertBlockEnd(nav);
  await assertSkipLink(nav);
};

/** Collapsed rail: compact inset, logo-to-toggle gap and the square toggle. */
const assertCollapsed = async (section: HTMLElement) => {
  const nav = find(section, '.side-navigation[data-expanded="false"]');
  const compact = resolve(
    nav,
    "var(--ds-spacing-inset-surface-compact-inline)",
  );
  const mark = resolve(nav, "var(--ds-spacing-mark)");
  // The rail keeps its width: the brand column and two 16px sides.
  await expect(box(nav).width).toBeCloseTo(resolve(nav, "3.25rem"), 1);
  for (const part of regions(nav))
    for (const side of ["paddingInlineStart", "paddingInlineEnd"] as const)
      await expect(Number.parseFloat(getComputedStyle(part)[side])).toBeCloseTo(
        compact,
        1,
      );

  const brand = find(nav, ".brand-container");
  const toggle = find(nav, ".collapse-toggle");
  await expect(box(toggle).top - box(brand).bottom).toBeCloseTo(mark, 1);
  // Known limit: on Sites the square reaches 0.45px into each compact inset.
  // It must stay inside the rail's border box and centred within 0.5px.
  await expect(box(toggle).left).toBeGreaterThanOrEqual(box(nav).left);
  await expect(box(toggle).right).toBeLessThanOrEqual(box(nav).right);
  await expect(
    Math.abs(
      (box(toggle).left + box(toggle).right) / 2 -
        (box(nav).left + box(nav).right) / 2,
    ),
  ).toBeLessThanOrEqual(0.5);

  const style = getComputedStyle(toggle);
  const seat = resolve(toggle, "var(--ds-control-padding-block)");
  await expect(Number.parseFloat(style.paddingBlockStart)).toBeCloseTo(seat, 1);
  await expect(Number.parseFloat(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
  const side =
    resolve(toggle, "var(--ds-typography-body-line-height)") + 2 * seat;
  await expect(box(toggle).width).toBeCloseTo(side, 1);
  await expect(box(toggle).height).toBeCloseTo(side, 1);
  await assertBlockEnd(nav);
  await assertSkipLink(nav);

  // An expandable's popover attaches to its summary.
  const details = nav.querySelector<HTMLDetailsElement>(
    ":scope > .side-navigation-footer details",
  );
  if (!details) throw new Error("Missing footer expandable");
  details.open = true;
  try {
    const popup = find(details, ".children");
    await waitFor(() =>
      expect(getComputedStyle(popup).display).not.toBe("none"),
    );
    await expect(
      box(popup).left - box(find(details, "summary")).right,
    ).toBeCloseTo(0, 1);
  } finally {
    details.open = false;
  }
};

/** The create-context action is an icon beside its label. */
const assertMenuMark = async (canvas: HTMLElement) => {
  const row = await waitFor(() => {
    const element = canvas.ownerDocument.querySelector<HTMLElement>(
      ".contextual-menu-item .create-context",
    );
    if (!element) throw new Error("Missing create-context row");
    return element;
  });
  const icon = find(row, "svg, .icon");
  const label = find(row, ".label");
  await expect(box(label).left - box(icon).right).toBeCloseTo(
    resolve(row, "var(--ds-spacing-mark)"),
    1,
  );
  // A context's name and its description abut.
  const content = find(
    canvas.ownerDocument.documentElement,
    ".contextual-menu-item .content:has(.description)",
  );
  await expect(
    box(find(content, ".description")).top - box(find(content, ".name")).bottom,
  ).toBeCloseTo(0, 1);
};

const assertAll = async (canvas: HTMLElement) => {
  for (const tier of tiers) {
    const section = find(canvas, `[data-sidenav-tier="${tier}"]`);
    await assertExpanded(section);
    await assertCollapsed(section);
  }
  await assertMenuMark(canvas);
};

const Panels = () => (
  <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
    {tiers.map((tier) => (
      <section
        className={tier}
        data-sidenav-tier={tier}
        key={tier}
        style={{ display: "grid", gap: "0.5rem" }}
      >
        <h2>{tierLabels[tier]}</h2>
        <div style={{ display: "flex", gap: "2rem", alignItems: "start" }}>
          {[true, false].map((expanded) => (
            <div key={String(expanded)} style={{ blockSize: "30rem" }}>
              <SideNavigation
                {...fixture}
                applicationName="Application"
                brand={
                  <span role="img" aria-label="Brand">
                    ●
                  </span>
                }
                defaultExpanded={expanded}
                keyboardShortcut={false}
                contextSwitcher={{
                  title: "Context",
                  currentContext: { key: "one", name: "Context one" },
                  contexts: [
                    { key: "one", name: "Context one" },
                    {
                      key: "two",
                      name: "Context two",
                      description: "Staging",
                    },
                  ],
                  ...(tier === "app" && expanded
                    ? { open: true, onCreateContext: () => undefined }
                    : {}),
                }}
              />
            </div>
          ))}
        </div>
      </section>
    ))}
  </main>
);

const meta = {
  title: "Components/SideNavigation/Spacing adoption",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The panel separates its regions, and Content its groups, by one group
 * gap. The toggle sits one mark gap from the title (or, collapsed, from the
 * logo); the collapsed rail takes the compact surface inset; and the toggle
 * is the icon-only square of the control seat. The panel owns its block-end
 * inset, a focused skip link seats its text inside the panel gutter, and a
 * context's name and description abut. Each check then repeats with distinct
 * role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => <Panels />,
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    await assertAll(canvasElement);
    const root = canvasElement.ownerDocument.documentElement;
    // The open context menu is portaled under its own product root.
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-sidenav-tier]"),
      ...root.querySelectorAll<HTMLElement>(".contextual-menu__surface"),
    ];
    for (const element of sections)
      for (const [name, value] of Object.entries(testRoles))
        element.style.setProperty(name, value);
    try {
      await assertAll(canvasElement);
    } finally {
      for (const element of sections)
        for (const name of Object.keys(testRoles))
          element.style.removeProperty(name);
    }
  },
};

/** Below the small breakpoint the toggle is a text action. */
export const MobileToggle: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-sidenav-tier={tier} key={tier}>
          <SideNavigation
            {...fixture}
            applicationName="Application"
            defaultExpanded={false}
            keyboardShortcut={false}
          />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    if (!window.matchMedia("(width < 620px)").matches) return;
    const check = async () => {
      for (const tier of tiers) {
        const section = find(canvasElement, `[data-sidenav-tier="${tier}"]`);
        const toggle = find(section, ".collapse-toggle");
        const style = getComputedStyle(toggle);
        const action = resolve(toggle, "var(--ds-spacing-action)");
        const seat = resolve(toggle, "var(--ds-control-padding-block)");
        await expect(Number.parseFloat(style.paddingInlineStart)).toBeCloseTo(
          action,
          1,
        );
        await expect(Number.parseFloat(style.paddingInlineEnd)).toBeCloseTo(
          action,
          1,
        );
        await expect(Number.parseFloat(style.paddingBlockStart)).toBeCloseTo(
          seat,
          1,
        );
        // The panel, not the menu-closed header, owns the block-end inset.
        const nav = find(section, ".side-navigation");
        await expect(
          px(
            getComputedStyle(find(nav, ".side-navigation-header"))
              .paddingBlockEnd,
          ),
        ).toBe(0);
        await expect(px(getComputedStyle(nav).paddingBlockEnd)).toBeCloseTo(
          resolve(nav, "var(--ds-spacing-inset-surface-compact-block)"),
          1,
        );
      }
    };
    await check();
    const sections = canvasElement.querySelectorAll<HTMLElement>(
      "[data-sidenav-tier]",
    );
    for (const section of sections) {
      section.style.setProperty("--ds-spacing-action", "13px");
      section.style.setProperty("--ds-spacing-control-inset", "3px");
      section.style.setProperty(
        "--ds-spacing-inset-surface-compact-block",
        "5px",
      );
    }
    try {
      await check();
    } finally {
      for (const section of sections) {
        section.style.removeProperty("--ds-spacing-action");
        section.style.removeProperty("--ds-spacing-control-inset");
        section.style.removeProperty(
          "--ds-spacing-inset-surface-compact-block",
        );
      }
    }
  },
};
