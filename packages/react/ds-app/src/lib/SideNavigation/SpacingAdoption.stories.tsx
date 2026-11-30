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

/**
 * The panel owns its block-end inset and the footer carries none; its
 * block-start stays flush.
 */
const assertBlockEdges = async (nav: HTMLElement) => {
  const inset = resolve(nav, "var(--ds-spacing-inset-surface-compact-block)");
  const footer = find(nav, ":scope > .side-navigation-footer");
  await expect(px(getComputedStyle(nav).paddingBlockEnd)).toBeCloseTo(inset, 1);
  await expect(px(getComputedStyle(footer).paddingBlockEnd)).toBe(0);
  await expect(box(nav).bottom - box(footer).bottom).toBeCloseTo(inset, 1);
  await expect(px(getComputedStyle(nav).paddingBlockStart)).toBe(0);
  await expect(box(regions(nav)[0]).top).toBeCloseTo(box(nav).top, 1);
};

const outline = (element: Element) => {
  const style = getComputedStyle(element);
  return [
    style.outlineStyle,
    style.outlineWidth,
    style.outlineOffset,
    style.outlineColor,
  ].join(" ");
};

/**
 * A focused skip link appears, seats its text and sits in from the panel
 * gutter. Its focus paint is the browser's, as on a plain link, so it matches
 * no shared skip-link rule.
 */
const assertSkipLink = async (nav: HTMLElement) => {
  const link = find(nav, ":scope > .skip-link");
  const text = find(link, ":scope > .spacing-control-seat-metrics");
  const reference = document.createElement("a");
  reference.href = "#reference";
  reference.textContent = "Reference";
  reference.style.cssText = "position:absolute;inset:0 auto auto 0";
  nav.parentElement?.append(reference);
  try {
    reference.focus();
    const plain = outline(reference);
    link.focus();
    link.scrollIntoView({ block: "center" });
    await expect(link.matches(":focus-visible")).toBe(true);
    await expect(outline(link)).toBe(plain);
    const { left, top, width, height } = box(link);
    await expect(width).toBeGreaterThan(1);
    await expect(height).toBeGreaterThan(1);
    await expect(
      link.contains(
        link.ownerDocument.elementFromPoint(left + width / 2, top + height / 2),
      ),
    ).toBe(true);
    const style = getComputedStyle(text);
    const gutter = resolve(nav, "var(--sidenav-surface-inset-inline)");
    const seat = resolve(text, "var(--ds-control-padding-block)");
    await expect(seat).toBeGreaterThan(0);
    await expect(px(style.paddingInlineStart)).toBeCloseTo(gutter, 1);
    await expect(px(style.paddingInlineEnd)).toBeCloseTo(gutter, 1);
    await expect(px(style.paddingBlockStart)).toBeCloseTo(seat, 1);
    await expect(px(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
    await expect(box(text).height).toBeCloseTo(height, 1);
  } finally {
    link.blur();
    reference.remove();
  }
};

const regions = (nav: Element) =>
  [...nav.children].filter(
    (node) =>
      node.matches(
        ".side-navigation-header,.side-navigation-content,.side-navigation-footer",
      ) && box(node).height > 0,
  );

/** Expanded panel: region gaps, group gaps and the title-to-toggle gap. */
const assertExpanded = async (section: HTMLElement) => {
  const nav = find(section, '.side-navigation[data-expanded="true"]');
  const group = resolve(nav, "var(--ds-spacing-group)");
  const mark = resolve(nav, "var(--ds-spacing-mark)");
  const gutter = resolve(nav, "var(--ds-spacing-inset-surface-major-inline)");

  const parts = regions(nav);
  await expect(parts).toHaveLength(3);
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
  // The context switcher leads Content: inside its gutter, one group gap
  // above the navigation landmark.
  const content = find(nav, ".side-navigation-content");
  const switcher = find(content, ":scope > .side-navigation-context-switcher");
  await expect(box(switcher).left - box(content).left).toBeCloseTo(gutter, 1);
  await expect(box(content).right - box(switcher).right).toBeCloseTo(gutter, 1);
  await expect(
    box(find(content, ":scope > nav")).top - box(switcher).bottom,
  ).toBeCloseTo(group, 1);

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
  await assertBlockEdges(nav);
  await assertSkipLink(nav);
};

/**
 * Runs `check` with every anchor-positioning `@supports` block removed from
 * the document's stylesheets, so the popup takes its absolute fallback.
 */
const withoutAnchorPositioning = async (
  document: Document,
  check: () => Promise<void>,
) => {
  type Parent = { cssRules: CSSRuleList } & Pick<
    CSSGroupingRule,
    "deleteRule" | "insertRule"
  >;
  const removed: { parent: Parent; index: number; text: string }[] = [];
  const visit = (parent: Parent) => {
    for (let index = parent.cssRules.length - 1; index >= 0; index -= 1) {
      const rule = parent.cssRules[index];
      if (
        rule instanceof CSSSupportsRule &&
        rule.conditionText.includes("anchor-name")
      ) {
        removed.push({ parent, index, text: rule.cssText });
        parent.deleteRule(index);
      } else if ("cssRules" in rule) visit(rule as unknown as Parent);
    }
  };
  for (const sheet of document.styleSheets) visit(sheet);
  try {
    await check();
  } finally {
    for (const { parent, index, text } of removed.reverse())
      parent.insertRule(text, index);
  }
};

/**
 * An expandable's popover attaches to its summary's inline-end edge, in
 * either direction, on the anchored path and on its absolute fallback.
 */
const assertPopupAttached = async (nav: HTMLElement) => {
  const details = nav.querySelector<HTMLDetailsElement>(
    ":scope > .side-navigation-footer details",
  );
  if (!details) throw new Error("Missing footer expandable");
  const summary = find(details, "summary");
  const popup = find(details, ".children");
  const measure = (direction: "ltr" | "rtl", position: string) => async () => {
    summary.scrollIntoView({ block: "center" });
    details.open = true;
    try {
      await waitFor(() =>
        expect(getComputedStyle(popup).display).not.toBe("none"),
      );
      await expect(getComputedStyle(popup).position).toBe(position);
      await expect(
        direction === "ltr"
          ? box(popup).left - box(summary).right
          : box(summary).left - box(popup).right,
      ).toBeCloseTo(0, 1);
    } finally {
      details.open = false;
    }
  };
  for (const direction of ["ltr", "rtl"] as const) {
    nav.dir = direction;
    try {
      await measure(direction, "fixed")();
      await withoutAnchorPositioning(
        nav.ownerDocument,
        measure(direction, "absolute"),
      );
    } finally {
      nav.removeAttribute("dir");
    }
  }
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
  await assertBlockEdges(nav);
  await assertSkipLink(nav);
  await assertPopupAttached(nav);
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
                  currentContext: {
                    key: "one",
                    name: "Context one",
                    description: "Production",
                  },
                  contexts: [
                    {
                      key: "one",
                      name: "Context one",
                      description: "Production",
                    },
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
 * inset and keeps a flush block-start; a focused skip link appears with the
 * browser's focus paint and seats its text inside the panel gutter; a
 * collapsed expandable's popover attaches to its row in either direction,
 * anchored or on its fallback; and a context's name and description abut.
 * Each check then repeats with distinct role values that no tier uses.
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
        await expect(Number.parseFloat(style.paddingBlockEnd)).toBeCloseTo(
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

const longRoot: SideNavigationProps["root"] = {
  key: "root",
  items: Array.from({ length: 6 }, (_, group) => ({
    key: `group-${group}`,
    label: `Group ${group + 1}`,
    items: Array.from({ length: 3 }, (_, item) => ({
      key: `group-${group}-item-${item}`,
      url: `#group-${group}-item-${item}`,
      label: `Item ${item + 1}`,
    })),
  })),
};

const fadeActive = (content: Element, side: "::before" | "::after") =>
  getComputedStyle(content, side).content !== "none";

/**
 * In an overflowing panel each scroll fade takes no room, including the gap
 * beside it: at the top, midpoint and bottom, the scroll extent is exactly
 * the groups' own extent, and the first group starts at the scroll origin.
 */
const assertFades = async (nav: HTMLElement) => {
  const content = find(nav, ":scope > .side-navigation-content");
  const groups = [
    ...content.querySelectorAll<HTMLElement>(".side-navigation-group"),
  ];
  await expect(content.scrollHeight).toBeGreaterThan(
    content.clientHeight + 100,
  );
  const style = getComputedStyle(content);
  const extent =
    box(groups[groups.length - 1]).bottom -
    box(groups[0]).top +
    px(style.paddingBlockStart) +
    px(style.paddingBlockEnd);
  // The browser clamps an oversized offset to the real end, which at browser
  // zoom is a fraction beyond scrollHeight - clientHeight.
  const end = content.scrollHeight;
  for (const [scrollTop, before, after] of [
    [0, false, true],
    [Math.round((content.scrollHeight - content.clientHeight) / 2), true, true],
    [end, true, false],
  ] as const) {
    content.scrollTop = scrollTop;
    await waitFor(() => {
      expect(fadeActive(content, "::before")).toBe(before);
      expect(fadeActive(content, "::after")).toBe(after);
    });
    await expect(Math.abs(content.scrollHeight - extent)).toBeLessThanOrEqual(
      1,
    );
    await expect(
      box(groups[0]).top -
        (box(content).top - content.scrollTop) -
        px(style.paddingBlockStart),
    ).toBeCloseTo(0, 1);
  }
  content.scrollTop = 0;
};

/**
 * The content scrolls under fades that cover its edges without moving or
 * spacing its groups, then repeats with distinct role values that no tier
 * uses.
 */
export const ScrollFades: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, max-content)",
        gap: "2rem",
        padding: "1rem",
      }}
    >
      {tiers.map((tier) => (
        <section className={tier} data-sidenav-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <div style={{ blockSize: "20rem" }}>
            <SideNavigation
              root={longRoot}
              applicationName="Application"
              defaultExpanded
              keyboardShortcut={false}
            />
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-sidenav-tier]"),
    ];
    for (const section of sections)
      await assertFades(find(section, ".side-navigation"));
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections)
        await assertFades(find(section, ".side-navigation"));
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};
