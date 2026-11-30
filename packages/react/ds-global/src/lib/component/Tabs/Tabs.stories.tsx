import { useRoute } from "@canonical/router-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import {
  machineTabsRoot,
  productTabsRoot,
  productTabsWithInertRoot,
  routerTabsRoot,
} from "../../../storybook/tabs/fixtures.js";
import {
  HashLink,
  withHashRouter,
} from "../../../storybook/tabs/story-utils.js";
import { Badge } from "../Badge/index.js";
import Component from "./Tabs.js";
import type { TabItem } from "./types.js";
import "../../../storybook/tabs/static-indicators.css";

const meta = {
  title: "components/Tabs",
  component: Component,
  args: {
    "aria-label": "Sections",
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof Component>;

/**
 * Default: tabs render as plain `<a>` links (no router). The fixture urls are
 * hash-relative (`#/overview`), so activating a tab stays on the page. The tab
 * matching `currentUrl` is marked active.
 */
export const Default: Story = {
  args: {
    navigationRoot: productTabsRoot,
    currentUrl: "#/overview",
  },
};

/**
 * A tab whose item has no `url` renders as inert, muted text rather than a link.
 */
export const WithInertTab: Story = {
  args: {
    navigationRoot: productTabsWithInertRoot,
    currentUrl: "#/overview",
  },
};

/**
 * Overflow: when the tabs exceed the container width the strip scrolls
 * horizontally.
 */
export const Overflow: Story = {
  args: {
    navigationRoot: machineTabsRoot,
    currentUrl: "#/overview",
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "20rem" }}>
        <Story />
      </div>
    ),
  ],
};

/**
 * Router integration via a custom `LinkComponent`.
 *
 * Tabs is router-agnostic — it only knows `LinkComponentProps`. This story
 * injects a `HashLink` adapter and derives `currentUrl` from the live route
 * (`useRoute()`), so tabs navigate client-side and the active tab follows
 * navigation. This is the pattern for wiring Tabs to a real router (e.g.
 * `@canonical/router-react`, Next.js, React Router). The other stories use the
 * default `<a>` and need no router.
 */
export const WithRouterLink: Story = {
  args: {
    navigationRoot: routerTabsRoot,
  },
  decorators: [withHashRouter],
  render: (args) => {
    const { pathname } = useRoute();
    return (
      <Component {...args} currentUrl={pathname} LinkComponent={HashLink} />
    );
  },
};

const tiers = [
  { tier: "site", label: "Sites" },
  { tier: "docs", label: "Documentation" },
  { tier: "app", label: "Applications" },
] as const;

const indicatorRoot = (slot?: ReactNode): TabItem => ({
  key: "root",
  items: [
    { label: "Overview", url: "#/overview" },
    { label: "Machines", slot, url: "#/machines" },
  ],
});

/**
 * Static, noninteractive content in a tab's indicator slot, beside the same
 * tabs without it, in each tier. The Badge sits on the label's baseline and
 * the tab keeps its height. Chips are not supported in tabs.
 */
export const StaticIndicators: Story = {
  render: () => (
    <main className="tabs-indicator-proof">
      <div className="tabs-indicator-grid">
        {tiers.map(({ tier, label }) => (
          <section key={tier} className={`${tier} tabs-indicator-case`}>
            <h2>{label}</h2>
            <div className="tabs-indicator-pair">
              <Component
                aria-label={`${label} tabs without an indicator`}
                navigationRoot={indicatorRoot()}
                currentUrl="#/overview"
              />
              <Component
                aria-label={`${label} tabs with a Badge indicator`}
                navigationRoot={indicatorRoot(<Badge value={42} />)}
                currentUrl="#/overview"
              />
            </div>
          </section>
        ))}
      </div>
    </main>
  ),
};
