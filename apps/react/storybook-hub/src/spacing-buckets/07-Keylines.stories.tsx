import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  BucketPage,
  bucketStory,
  DesktopFrame,
  Peer,
  Row,
  type Tier,
} from "./measure.js";

const meta = {
  title: "Spacing buckets/07 Keylines",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const contexts = [
  { key: "one", name: "Context one", description: "First" },
  { key: "two", name: "Context two", description: "Second" },
];

function Navigation({
  tier,
  dir,
}: {
  readonly tier: Tier;
  readonly dir: "ltr" | "rtl";
}) {
  const [context, setContext] = useState(contexts[0] as (typeof contexts)[0]);
  return (
    <DesktopFrame
      title="SideNavigation"
      className={tier}
      dir={dir}
      blockSize="28rem"
    >
      <SideNavigation
        applicationName={tier}
        brand={<span aria-hidden="true">●</span>}
        defaultExpanded
        keyboardShortcut={false}
        currentUrl="#/nested"
        root={{
          key: "root",
          items: [
            {
              key: "group",
              label: "Group header",
              items: [
                {
                  key: "parent",
                  label: "Parent label",
                  icon: "folder",
                  items: [{ url: "#/nested", label: "Nested label" }],
                },
                { key: "markless", label: "Parent without mark" },
              ],
            },
          ],
        }}
        contextSwitcher={{
          title: "Context header",
          currentContext: context,
          contexts,
          onContextChange: setContext,
        }}
      />
    </DesktopFrame>
  );
}

/**
 * Nested labels continue their parent's label keyline: the parent's start
 * inset plus the icon size plus the mark gap, derived, never authored. The
 * pink lines are each label's text start; in the mirrored row they run from
 * the right edge.
 */
export const Keylines: Story = {
  name: "07 Keylines",
  render: () => (
    <BucketPage
      rule="Nested labels continue their parent's label keyline, derived from the row's start inset, icon size and mark gap; a ContextSwitcher keeps its select box edge on that keyline."
      why="A nested label belongs to the label above it, so it starts where that label's text starts, not at a new indent of its own."
    >
      {(tier) =>
        (["ltr", "rtl"] as const).map((dir) => (
          <div key={dir} dir={dir}>
            <Row>
              <Peer
                name={`Accordion (${dir})`}
                measure="keyline"
                target="summary, .content > *"
              >
                <Accordion>
                  <Accordion.Item heading="Disclosure title" expanded>
                    <p className="p">Nested prose label</p>
                  </Accordion.Item>
                </Accordion>
              </Peer>
              <Peer
                name={`SideNavigation (${dir})`}
                measure="keyline"
                target=".side-navigation li > a, .side-navigation li > span, .side-navigation summary"
                edge=".side-navigation-context-switcher button"
              >
                <Navigation tier={tier} dir={dir} />
              </Peer>
            </Row>
          </div>
        ))
      }
    </BucketPage>
  ),
};
