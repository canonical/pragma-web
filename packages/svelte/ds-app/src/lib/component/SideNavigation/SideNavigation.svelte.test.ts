// Ported from @canonical/react-ds-app SideNavigation

import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import type { RenderResult } from "vitest-browser-svelte";
import { render } from "vitest-browser-svelte";
import SideNavigation from "./SideNavigation.svelte";
import { brand, fixtureText } from "./test.fixtures.svelte";
import type { FooterRoot, NavRoot } from "./types.js";

// root.items are groups; navigable links live in a group's own items. Here a
// single unlabelled group holds the links (no header rendered).
const root: NavRoot = {
  key: "root",
  items: [
    {
      key: "main",
      items: [
        { url: "/machines", label: "Machines" },
        { url: "/devices", label: "Devices" },
      ],
    },
  ],
};

const footerRoot: FooterRoot = {
  key: "footer",
  items: [{ label: "Settings", url: "/settings" }],
};

const contextSwitcher = {
  currentContext: { key: "default", name: "default", description: "Default" },
  contexts: [
    { key: "default", name: "default", description: "Default" },
    { key: "staging", name: "staging", description: "Staging" },
  ],
};

const pressCtrlB = () =>
  window.dispatchEvent(
    new KeyboardEvent("keydown", { key: "b", ctrlKey: true, cancelable: true }),
  );

function componentRoot(page: RenderResult<typeof SideNavigation>): HTMLElement {
  return page.container.firstElementChild as HTMLElement;
}

describe("SideNavigation", () => {
  // A desktop viewport: at 620px and below the rail collapses after mount and the
  // content region is hidden.
  beforeEach(async () => {
    await browser.viewport(1024, 768);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders as a self-contained nav landmark", async () => {
    const page = await render(SideNavigation, { root });
    await expect
      .element(page.getByRole("navigation", { name: "Main navigation" }))
      .toBeInTheDocument();
  });

  it("allows overriding the default aria-label", async () => {
    const page = await render(SideNavigation, {
      root,
      "aria-label": "Product navigation",
    });
    await expect
      .element(page.getByRole("navigation", { name: "Product navigation" }))
      .toBeInTheDocument();
  });

  it("renders its built-in text from messages, for translation", async () => {
    const page = await render(SideNavigation, {
      root,
      messages: {
        skipToContent: () => "Aller au contenu principal",
        navigation: () => "Navigation principale",
        collapseNavigation: () => "Réduire la navigation",
        closeMenu: () => "Fermer le menu",
      },
    });

    // The skip link is visually hidden until focused, so query the DOM.
    expect(componentRoot(page).querySelector(".skip-link")?.textContent).toBe(
      "Aller au contenu principal",
    );
    await expect
      .element(page.getByRole("navigation", { name: "Navigation principale" }))
      .toBeInTheDocument();
    const toggle = page.getByRole("button", { name: "Réduire la navigation" });
    expect(toggle.element().textContent).toContain("Fermer le menu");
  });

  it("keeps the English default for any message left out", async () => {
    const page = await render(SideNavigation, {
      root,
      messages: { navigation: () => "Navigation principale" },
    });

    expect(componentRoot(page).querySelector(".skip-link")?.textContent).toBe(
      "Skip to main content",
    );
    await expect
      .element(page.getByRole("button", { name: "Collapse navigation" }))
      .toBeInTheDocument();
  });

  it("renders the skip link first in DOM order", async () => {
    const page = await render(SideNavigation, { root });
    const first = componentRoot(page).firstElementChild;
    expect(first?.classList.contains("skip-link")).toBe(true);
    expect(first?.textContent).toBe("Skip to main content");
    expect(first?.getAttribute("href")).toBe("#main-content");
  });

  it("points the skip link at the skipTo target", async () => {
    const page = await render(SideNavigation, { root, skipTo: "#my-main" });
    expect(
      componentRoot(page).querySelector(".skip-link")?.getAttribute("href"),
    ).toBe("#my-main");
  });

  it("renders the root items in the content region", async () => {
    const page = await render(SideNavigation, { root });
    await expect.element(page.getByText("Machines")).toBeInTheDocument();
    await expect.element(page.getByText("Devices")).toBeInTheDocument();
  });

  it("applies the base and custom class to the root", async () => {
    const page = await render(SideNavigation, { root, class: "custom-class" });
    await expect.element(componentRoot(page)).toHaveClass("ds");
    await expect.element(componentRoot(page)).toHaveClass("side-navigation");
    await expect.element(componentRoot(page)).toHaveClass("custom-class");
  });

  it("passes native attributes through to the root", async () => {
    const page = await render(SideNavigation, {
      root,
      "data-testid": "side-navigation",
    });
    expect(componentRoot(page).dataset.testid).toBe("side-navigation");
  });

  it("renders the brand in the header", async () => {
    const page = await render(SideNavigation, { root, brand });
    await expect.element(page.getByText(fixtureText.brand)).toBeInTheDocument();
  });

  it("renders the application name in the header", async () => {
    const page = await render(SideNavigation, {
      root,
      applicationName: "MAAS",
    });
    await expect
      .element(page.getByRole("heading", { name: "MAAS" }))
      .toBeInTheDocument();
  });

  it("renders the footer items when footerRoot is provided", async () => {
    const page = await render(SideNavigation, { root, footerRoot });
    await expect.element(page.getByText("Settings")).toBeInTheDocument();
  });

  it("always renders the footer region, empty without footerRoot", async () => {
    // The anatomy gives the Footer cardinality 1.
    const page = await render(SideNavigation, { root });
    const footer = componentRoot(page).querySelector(
      ":scope > .ds.side-navigation-primary > footer.ds.side-navigation-footer",
    );
    expect(footer).not.toBeNull();
    expect(footer?.querySelector("li")).toBeNull();
  });

  it("marks the currentUrl item as the current page", async () => {
    const page = await render(SideNavigation, { root, currentUrl: "/devices" });
    await expect
      .element(page.getByRole("link", { name: "Devices" }))
      .toHaveAttribute("aria-current", "page");
    await expect
      .element(page.getByRole("link", { name: "Machines" }))
      .not.toHaveAttribute("aria-current");
  });

  it("follows currentUrl when it changes", async () => {
    const page = await render(SideNavigation, { root, currentUrl: "/devices" });
    await page.rerender({ currentUrl: "/machines" });
    await expect
      .element(page.getByRole("link", { name: "Machines" }))
      .toHaveAttribute("aria-current", "page");
    await expect
      .element(page.getByRole("link", { name: "Devices" }))
      .not.toHaveAttribute("aria-current");
  });

  it("toggles expanded state (uncontrolled) and reflects it on the root", async () => {
    const page = await render(SideNavigation, { root });
    const element = componentRoot(page);
    expect(element.dataset.expanded).toBe("true");

    await page.getByRole("button", { name: "Collapse navigation" }).click();
    await expect.element(element).toHaveAttribute("data-expanded", "false");

    // The attribute is the single source of truth for the rail state: no
    // collapsed class is authored on the root.
    expect(element.className).toBe("ds side-navigation");
  });

  it("hides the content region when collapsed", async () => {
    const page = await render(SideNavigation, {
      root,
      defaultExpanded: false,
    });
    await expect
      .element(page.getByRole("navigation", { includeHidden: true }))
      .not.toBeVisible();
  });

  it("wires the toggle's aria-controls to the content region", async () => {
    const page = await render(SideNavigation, { root });
    const toggle = page.getByRole("button", { name: "Collapse navigation" });
    const controlledId = toggle.element().getAttribute("aria-controls");
    expect(controlledId).toBeTruthy();
    const region = document.getElementById(controlledId as string);
    expect(region?.classList.contains("side-navigation-content")).toBe(true);
    expect(region?.contains(page.getByText("Machines").element())).toBe(true);
  });

  it("keeps the footer's expandable sub-items in the DOM when collapsed", async () => {
    // Collapse is CSS-only: the popover degradation shows the sub-items, but
    // the tree must render regardless so Tab navigation and the
    // accessibility tree survive.
    const footerWithExpandable: FooterRoot = {
      key: "footer",
      items: [
        { label: "Account", items: [{ label: "Profile", url: "/profile" }] },
      ],
    };
    const page = await render(SideNavigation, {
      root,
      defaultExpanded: false,
      footerRoot: footerWithExpandable,
    });
    expect(page.container.querySelector('a[href="/profile"]')).not.toBeNull();
    expect(page.container.querySelector("details")).not.toBeNull();
  });

  it("marks the active footer row and opens its expandable parent", async () => {
    const footerWithExpandable: FooterRoot = {
      key: "footer",
      items: [
        { label: "Settings", url: "/settings" },
        { label: "Account", items: [{ label: "Profile", url: "/profile" }] },
      ],
    };
    const page = await render(SideNavigation, {
      root,
      footerRoot: footerWithExpandable,
      currentUrl: "/profile",
    });
    expect(
      page
        .getByRole("link", { name: "Profile" })
        .element()
        .closest("li")
        ?.getAttribute("data-active"),
    ).toBe("true");
    expect(
      page
        .getByRole("link", { name: "Settings" })
        .element()
        .closest("li")
        ?.hasAttribute("data-active"),
    ).toBe(false);
    expect(page.container.querySelector("details")?.hasAttribute("open")).toBe(
      true,
    );
  });

  it("collapses via the Ctrl+B shortcut by default", async () => {
    const page = await render(SideNavigation, { root });
    pressCtrlB();
    await expect
      .element(componentRoot(page))
      .toHaveAttribute("data-expanded", "false");
  });

  it("ignores the Ctrl+B shortcut when keyboardShortcut is false", async () => {
    const page = await render(SideNavigation, {
      root,
      keyboardShortcut: false,
    });
    pressCtrlB();
    await tick();
    expect(componentRoot(page).dataset.expanded).toBe("true");
  });

  it("collapses after mount on a small viewport when defaultExpanded is left unset", async () => {
    // The expanded state renders as a fullscreen overlay below the small
    // breakpoint, so the unset default must not ship as a first-paint
    // takeover on a phone.
    await browser.viewport(620, 800);
    const page = await render(SideNavigation, { root });
    await expect
      .element(componentRoot(page))
      .toHaveAttribute("data-expanded", "false");
  });

  it("keeps an explicit defaultExpanded on every viewport", async () => {
    await browser.viewport(620, 800);
    const page = await render(SideNavigation, { root, defaultExpanded: true });
    await tick();
    expect(componentRoot(page).dataset.expanded).toBe("true");
  });

  it("fills the mobile header corner and highlights it only on hover in both states", async () => {
    await browser.viewport(400, 800);
    const primary = "rgb(248, 248, 248)";
    const hover = "rgb(255, 255, 255)";
    const page = await render(SideNavigation, {
      root,
      brand,
      defaultExpanded: false,
      style: `--sidenav-pane-background:${primary};--color-foreground-navigation-primary-layer2:${hover};--dimension-600:48px;--dimension-200:16px;--sidenav-row-inset-inline:16px`,
    });
    const logo = page.container.querySelector(".logo-mark");
    if (!logo) throw new Error("Missing header logo");

    for (const name of ["Expand navigation", "Collapse navigation"]) {
      const toggle = page.getByRole("button", { name });
      const element = toggle.element();
      const header = element.closest("header");
      if (!header) throw new Error("Missing menu header");

      await userEvent.hover(logo, { force: true });
      expect(getComputedStyle(header).backgroundColor).toBe(primary);
      expect(getComputedStyle(element).backgroundColor).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(
        getComputedStyle(element.closest(".tooltip-area") ?? element)
          .backgroundColor,
      ).toBe("rgba(0, 0, 0, 0)");

      const bounds = element.getBoundingClientRect();
      const headerBounds = header.getBoundingClientRect();
      expect(bounds.top).toBeCloseTo(headerBounds.top);
      expect(bounds.right).toBeCloseTo(headerBounds.right);
      expect(bounds.bottom).toBeCloseTo(headerBounds.bottom);

      await toggle.hover({ position: { x: bounds.width - 2, y: 2 } });
      expect(getComputedStyle(element).backgroundColor).toBe(hover);
      await toggle.click({ position: { x: bounds.width - 2, y: 2 } });
    }
    expect(componentRoot(page).dataset.expanded).toBe("false");
  });

  it("stays expanded on a wide viewport when defaultExpanded is left unset", async () => {
    const page = await render(SideNavigation, { root });
    await tick();
    expect(componentRoot(page).dataset.expanded).toBe("true");
  });

  it("responds to the collapse shortcut when keyboardShortcut is enabled", async () => {
    const page = await render(SideNavigation, {
      root,
      keyboardShortcut: true,
    });
    pressCtrlB();
    await expect
      .element(componentRoot(page))
      .toHaveAttribute("data-expanded", "false");
  });

  it("links the logo to the first item that links to a page by default", async () => {
    const page = await render(SideNavigation, {
      root,
      applicationName: "Acme",
    });
    await expect
      .element(page.getByRole("link", { name: "Acme" }))
      .toHaveAttribute("href", "/machines");
  });

  it("links the logo to logoUrl when given", async () => {
    const page = await render(SideNavigation, {
      root,
      applicationName: "Acme",
      logoUrl: "/home",
    });
    await expect
      .element(page.getByRole("link", { name: "Acme" }))
      .toHaveAttribute("href", "/home");
  });

  it("wraps both the logo mark and title in the logo link", async () => {
    const page = await render(SideNavigation, {
      root,
      applicationName: "App",
      brand,
    });
    const link = page.getByRole("link", { name: `${fixtureText.brand} App` });
    await expect.element(link).toHaveAttribute("href", "/machines");
    expect(link.element().querySelector(".logo-mark")?.textContent).toBe(
      fixtureText.brand,
    );
    expect(link.element().querySelector(".title")?.textContent).toBe("App");
  });

  it("names the logo link from messages.home without an application name", async () => {
    const page = await render(SideNavigation, {
      root,
      messages: { home: () => "Accueil" },
    });
    await expect
      .element(page.getByRole("link", { name: "Accueil" }))
      .toHaveAttribute("href", "/machines");
  });

  it("renders the logo without a link when nothing links to a page", async () => {
    const page = await render(SideNavigation, { applicationName: "Acme" });
    const logo = page.container.querySelector(
      ".ds.side-navigation-header > .logo",
    );
    expect(logo?.tagName).toBe("DIV");
  });

  it("names collapsed footer rows in tooltips, and expanded ones not", async () => {
    const page = await render(SideNavigation, { root, footerRoot });
    const footer = page.container.querySelector(
      ".ds.side-navigation-footer",
    ) as HTMLElement;
    expect(footer.querySelector(".tooltip-area")).toBeNull();

    await page.getByRole("button", { name: "Collapse navigation" }).click();
    await expect
      .poll(() => footer.querySelector(".tooltip-area"))
      .not.toBeNull();
  });

  it("orders focusable elements logo → collapse toggle → content → footer", async () => {
    const page = await render(SideNavigation, {
      root,
      footerRoot,
      applicationName: "Home",
    });
    const focusable = Array.from(
      page.container.querySelectorAll("a, button"),
    ) as HTMLElement[];
    const labels = focusable.map(
      (element) =>
        element.getAttribute("aria-label") || element.textContent?.trim(),
    );
    expect(labels).toEqual([
      "Skip to main content", // skip navigation, first in DOM order
      "Home", // logo
      "Collapse navigation", // collapse toggle
      "Machines", // content, top-to-bottom
      "Devices",
      "Settings", // footer, top-to-bottom
    ]);
  });

  it("renders the ContextSwitcher at the top of the content region, outside the nav landmark", async () => {
    // The anatomy places the context switcher inside SideNavigation.Content,
    // before the Nav.
    const page = await render(SideNavigation, { root, contextSwitcher });
    const switcher = page.container.querySelector(
      ".ds.side-navigation-context-switcher",
    ) as HTMLElement;
    expect(switcher).not.toBeNull();
    // Header, content region, footer.
    const pane = componentRoot(page).querySelector(
      ":scope > .ds.side-navigation-primary",
    ) as HTMLElement;
    expect(pane.children).toHaveLength(3);
    const region = switcher.parentElement as HTMLElement;
    expect(region.classList.contains("side-navigation-content")).toBe(true);
    const nav = page
      .getByRole("navigation", { name: "Main navigation" })
      .element();
    expect(nav.contains(switcher)).toBe(false);
    expect(switcher.nextElementSibling).toBe(nav);
  });

  it("centres muted primary group headings and aligns the context field with their text", async () => {
    const page = await render(SideNavigation, {
      root: {
        key: "root",
        items: [
          { key: "hardware", label: "Hardware", items: root.items?.[0]?.items },
        ],
      },
      contextSwitcher: { ...contextSwitcher, title: "Context" },
      style: [
        "--dimension-050:4px",
        "--dimension-100:8px",
        "--dimension-200:16px",
        "--dimension-400:32px",
        "--sidenav-row-inset-inline:16px",
        "--sidenav-row-inset-block:4px",
        "--sidenav-row-min-block-size:32px",
        "--sidenav-icon-size:16px",
        "--sidenav-icon-gap:8px",
        "--sidenav-label-inset:40px",
        "--typography-text-primary-font-size:14px",
        "--typography-text-primary-font-weight:400",
        "--typography-text-primary-line-height:20px",
        "--color-text-muted:rgb(100, 100, 100)",
      ].join(";"),
    });
    const heading = page.getByText("Hardware", { exact: true }).element();
    const caption = page.getByText("Context", { exact: true }).element();
    const trigger = page.container.querySelector(
      ".side-navigation-context-switcher .trigger",
    );
    if (!trigger) throw new Error("Missing context trigger");

    const styles = getComputedStyle(heading);
    expect(styles.color).toBe("rgb(100, 100, 100)");
    expect(styles.fontSize).toBe("14px");
    expect(styles.fontWeight).toBe("400");
    expect(styles.textTransform).toBe("none");
    expect(styles.paddingBlockStart).toBe(styles.paddingBlockEnd);
    const bounds = heading.getBoundingClientRect();
    expect(bounds.height).toBeCloseTo(32);
    const textLeft = bounds.left + 40;
    expect(caption.getBoundingClientRect().left).toBeCloseTo(textLeft);
    expect(trigger.getBoundingClientRect().left).toBeCloseTo(textLeft);
  });

  it("hides the ContextSwitcher when collapsed", async () => {
    // Collapsed, the primary pane's data-expanded hides the whole content region,
    // the switcher with it.
    const page = await render(SideNavigation, {
      root,
      defaultExpanded: false,
      contextSwitcher,
    });
    expect(componentRoot(page).dataset.expanded).toBe("false");
    const switcher = page.container.querySelector(
      ".ds.side-navigation-context-switcher",
    ) as HTMLElement;
    expect(switcher.hasAttribute("data-expanded")).toBe(false);
    await expect.element(switcher).not.toBeVisible();
  });

  it("renders links through the link snippet", async () => {
    const { customLink } = await import("./test.fixtures.svelte");
    const page = await render(SideNavigation, {
      root,
      footerRoot,
      link: customLink,
    });
    await expect
      .element(page.getByRole("link", { name: "Machines" }))
      .toHaveAttribute("href", "#/machines");
    await expect
      .element(page.getByRole("link", { name: "Settings" }))
      .toHaveAttribute("href", "#/settings");
  });

  describe("secondary navigation", () => {
    const withSecondary: NavRoot = {
      key: "root",
      items: [
        {
          key: "main",
          items: [
            { url: "/machines", label: "Machines" },
            {
              key: "settings",
              label: "Settings",
              icon: "settings",
              secondary: {
                items: [
                  {
                    key: "general",
                    label: "General",
                    items: [
                      { url: "/settings/security", label: "Security" },
                      { url: "/settings/storage", label: "Storage" },
                    ],
                  },
                ],
              },
            },
            {
              key: "account",
              label: "ada",
              secondary: {
                title: "Account settings",
                items: [
                  {
                    key: "profile",
                    items: [{ url: "/account/profile", label: "Profile" }],
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    it("renders an opener as a collapsed disclosure button", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      const opener = page.getByRole("button", { name: "Settings" });
      await expect.element(opener).toHaveAttribute("aria-expanded", "false");
      expect(opener.element().hasAttribute("aria-controls")).toBe(false);
      expect(
        page.container.querySelector(".ds.side-navigation-secondary"),
      ).toBeNull();
    });

    it("opens the pane titled after the opener, beside the primary pane", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      const opener = page.getByRole("button", { name: "Settings" });
      await opener.click();

      await expect.element(opener).toHaveAttribute("aria-expanded", "true");
      const pane = page.container.querySelector(
        ".ds.side-navigation-secondary",
      ) as HTMLElement;
      await expect.element(opener).toHaveAttribute("aria-controls", pane.id);
      expect(
        pane.previousElementSibling?.classList.contains(
          "side-navigation-primary",
        ),
      ).toBe(true);
      await expect
        .element(page.getByRole("heading", { level: 2, name: "Settings" }))
        .toBeInTheDocument();
      await expect
        .element(
          page
            .getByRole("navigation", { name: "Settings" })
            .getByRole("link", { name: "Security" }),
        )
        .toHaveAttribute("href", "/settings/security");
    });

    it("closes the pane when its opener is activated again", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      const opener = page.getByRole("button", { name: "Settings" });
      await opener.click();
      await opener.click();
      await expect.element(opener).toHaveAttribute("aria-expanded", "false");
      expect(
        page.container.querySelector(".ds.side-navigation-secondary"),
      ).toBeNull();
    });

    it("titles the pane with secondary.title when given", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      await page.getByRole("button", { name: "ada" }).click();
      await expect
        .element(page.getByRole("navigation", { name: "Account settings" }))
        .toBeInTheDocument();
    });

    it("hides the pane when another primary row is activated", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      await page.getByRole("button", { name: "Settings" }).click();
      const machines = page
        .getByRole("link", { name: "Machines" })
        .element() as HTMLAnchorElement;
      machines.addEventListener("click", (event) => event.preventDefault());
      machines.click();
      await tick();
      expect(
        page.container.querySelector(".ds.side-navigation-secondary"),
      ).toBeNull();
    });

    it("closes the pane when the rail collapses", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByRole("button", { name: "Collapse navigation" }).click();
      await expect
        .poll(() =>
          page.container.querySelector(".ds.side-navigation-secondary"),
        )
        .toBeNull();
    });

    it("reopens the pane holding the current page when the rail expands", async () => {
      const page = await render(SideNavigation, {
        root: withSecondary,
        currentUrl: "/settings/storage",
      });
      await page.getByRole("button", { name: "Collapse navigation" }).click();
      await expect
        .poll(() =>
          page.container.querySelector(".ds.side-navigation-secondary"),
        )
        .toBeNull();
      await page.getByRole("button", { name: "Expand navigation" }).click();
      await expect
        .element(page.getByRole("navigation", { name: "Settings" }))
        .toBeInTheDocument();
    });

    it("opens the pane holding the current page and marks its opener", async () => {
      const page = await render(SideNavigation, {
        root: withSecondary,
        currentUrl: "/settings/storage",
      });
      await expect
        .element(
          page
            .getByRole("navigation", { name: "Settings" })
            .getByRole("link", { name: "Storage" }),
        )
        .toHaveAttribute("aria-current", "page");
      expect(
        page.container
          .querySelector('.ds.side-navigation-item[data-variant="secondary"]')
          ?.getAttribute("data-active"),
      ).toBe("true");

      await page.rerender({ root: withSecondary, currentUrl: "/machines" });
      await expect
        .poll(() =>
          page.container.querySelector(".ds.side-navigation-secondary"),
        )
        .toBeNull();
    });
    it("closes the pane from its back button", async () => {
      const page = await render(SideNavigation, {
        root: withSecondary,
        messages: { back: () => "Retour" },
      });
      await page.getByRole("button", { name: "Settings" }).click();
      // The back button only shows at the small breakpoint and below.
      const back = page.container.querySelector(
        ".ds.side-navigation-secondary > .back",
      ) as HTMLButtonElement;
      expect(back.textContent).toContain("Retour");
      back.click();
      await expect
        .poll(() =>
          page.container.querySelector(".ds.side-navigation-secondary"),
        )
        .toBeNull();
    });

    it("moves focus through the drill-down on a small viewport", async () => {
      await browser.viewport(620, 800);
      const page = await render(SideNavigation, {
        root: withSecondary,
        defaultExpanded: true,
      });
      await page.getByRole("button", { name: "Settings" }).click();
      await expect
        .element(page.getByRole("navigation", { name: "Settings" }))
        .toBeVisible();
      expect(
        page.container.querySelector(".side-navigation-secondary .pane-title"),
      ).not.toBeVisible();
      await expect
        .element(
          page.getByRole("navigation", {
            name: "Main navigation",
            includeHidden: true,
          }),
        )
        .not.toBeVisible();
      await expect
        .element(page.getByRole("button", { name: "Back" }))
        .toHaveFocus();

      await page.getByRole("button", { name: "Back" }).click();
      await expect
        .element(page.getByRole("button", { name: "Settings" }))
        .toHaveFocus();

      await page.getByRole("button", { name: "Settings" }).click();
      await browser.viewport(621, 800);
      await expect
        .element(page.getByRole("heading", { name: "Settings" }))
        .toBeVisible();
      expect(
        page.container.querySelector(".side-navigation-secondary > .back"),
      ).not.toBeVisible();
    });

    it("shares the primary surface and normal Back background on mobile only", async () => {
      await browser.viewport(620, 800);
      const primary = "rgb(248, 248, 248)";
      const secondary = "rgb(241, 241, 241)";
      const page = await render(SideNavigation, {
        root: withSecondary,
        defaultExpanded: true,
        style: `--sidenav-pane-background:${primary};--sidenav-row-background:${primary};--sidenav-row-background-hover:rgb(235, 235, 235);--color-foreground-navigation-secondary:${secondary}`,
      });

      const background = (selector: string) => {
        const element = page.container.querySelector(selector);
        return element && getComputedStyle(element).backgroundColor;
      };

      expect(background(".side-navigation-primary")).toBe(primary);
      const opener = page.getByRole("button", { name: "Settings" });
      (opener.element() as HTMLElement).focus();
      await userEvent.keyboard("{Enter}");
      expect(background(".side-navigation-secondary")).toBe(primary);
      expect(background(".side-navigation-secondary nav .row")).toBe(primary);
      expect(background(".side-navigation-secondary > .back")).toBe(primary);

      await browser.viewport(621, 800);
      const primaryPane = page.container.querySelector(
        ".side-navigation-primary",
      );
      if (!primaryPane) throw new Error("Missing primary navigation");
      await userEvent.hover(primaryPane, {
        position: { x: 5, y: 5 },
        force: true,
      });
      expect(background(".side-navigation-secondary")).toBe(secondary);
      expect(background(".side-navigation-secondary nav .row")).toBe(secondary);
    });

    it("keeps focus on the opener on a wide viewport", async () => {
      const page = await render(SideNavigation, { root: withSecondary });
      const opener = page.getByRole("button", { name: "Settings" });
      await opener.click();
      await expect.element(opener).toHaveFocus();
    });
  });

  it("opens content and footer disclosures as mobile child pages", async () => {
    await browser.viewport(390, 844);
    const page = await render(SideNavigation, {
      defaultExpanded: true,
      root: {
        key: "root",
        items: [
          {
            key: "main",
            items: [
              {
                key: "help",
                label: "Help",
                items: [{ label: "Docs", url: "/docs" }],
              },
            ],
          },
        ],
      },
      footerRoot: {
        key: "footer",
        items: [
          {
            label: "Account",
            items: [{ label: "Sign out", control: "button" }],
          },
        ],
      },
    });

    const help = page
      .getByText("Help", { exact: true })
      .element()
      .closest("summary");
    expect(help).not.toBeNull();
    help?.focus();
    await userEvent.keyboard("{Enter}");
    const childNav = page.getByRole("navigation", { name: "Help" });
    await expect
      .element(childNav.getByRole("link", { name: "Docs" }))
      .toHaveFocus();
    await expect.element(page.getByRole("separator")).toBeVisible();

    const back = page.getByRole("button", { name: "Back" });
    await back.click();
    await expect.element(help).toHaveFocus();

    const account = page.getByText("Account", { exact: true });
    const accountSummary = account.element().closest("summary");
    expect(accountSummary).not.toBeNull();
    await account.click();
    await expect.element(back).toHaveFocus();
    await expect
      .element(
        page
          .getByRole("navigation", { name: "Account" })
          .getByRole("button", { name: "Sign out" }),
      )
      .toBeVisible();
    await back.click();
    await expect.element(accountSummary).toHaveFocus();
  });

  it("closes the menu on a context switch on a small viewport", async () => {
    await browser.viewport(400, 800);
    const oncontextchange = vi.fn();
    const page = await render(SideNavigation, {
      root,
      defaultExpanded: true,
      contextSwitcher: { ...contextSwitcher, oncontextchange },
    });
    await page.getByRole("button", { name: "default" }).click();
    await page.getByRole("menuitem", { name: /staging/ }).click();
    expect(oncontextchange).toHaveBeenCalledWith(contextSwitcher.contexts[1]);
    await expect
      .poll(() => componentRoot(page).getAttribute("data-expanded"))
      .toBe("false");
  });
});
