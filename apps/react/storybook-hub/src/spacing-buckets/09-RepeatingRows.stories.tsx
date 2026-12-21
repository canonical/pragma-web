import { ContextualMenu } from "@canonical/react-ds-global";
import {
  composeStories,
  type Meta,
  type StoryObj,
} from "@storybook/react-vite";
import { useEffect, useState } from "react";
import * as navigationStories from "../../../../../packages/react/ds-app/src/lib/SideNavigation/common/Content/Content.stories.js";
import { maasContentRoot } from "../../../../../packages/react/ds-app/src/storybook/navigation/fixtures.js";
import { LongScrollable } from "../../../../../packages/react/ds-global/src/lib/component/ContextualMenu/ContextualMenu.stories.js";
import { AccordionExample } from "./componentStories.js";
import { MachineTablePeer, MixedDataTable } from "./MixedDataTable.js";
import {
  BucketPage,
  bucketStory,
  DesktopFrame,
  Peer,
  Row,
  type Tier,
} from "./measure.js";

const meta = {
  id: "spacing-buckets-03-layout-03-03-repeating-rows",
  title: "Spacing buckets/03 Layout/03.03 Repeating rows",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const { Default: NavigationContent } = composeStories(navigationStories);

const navigationRoot = {
  key: "repeating-rows",
  items: [
    {
      key: "hardware-and-kvm",
      items: maasContentRoot.items
        ?.slice(0, 2)
        .flatMap((group) => group.items ?? []),
    },
  ],
};

function RowComparison({ tier }: { readonly tier: Tier }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(true), []);

  return (
    <section aria-labelledby={`repeating-rows-${tier}`}>
      <h3 className="h5" id={`repeating-rows-${tier}`}>
        Repeating rows
      </h3>
      <div className="ds spacing-bucket-row" data-layout="repeating">
        <p data-repeat-peer="body">
          Review the machines and check that each host is ready. Verify the
          network settings before proceeding with the next step.
        </p>
        <div data-repeat-peer="navigation">
          <DesktopFrame
            title="Side Navigation repeating rows"
            className={tier}
            blockSize="calc(5 * var(--_bucket-row-pitch) + var(--ds-spacing-baseline))"
          >
            <NavigationContent root={navigationRoot} />
          </DesktopFrame>
          <small>Side Navigation rows</small>
        </div>
        <div data-repeat-peer="menu">
          <ContextualMenu
            items={LongScrollable.args?.items?.slice(0, 5) ?? []}
            label="Select a timezone"
            open={open}
            onOpenChange={setOpen}
            distance="0px"
            maxWidth="192px"
            autoFit={false}
            preferredDirections={[{ side: "block-end", align: "start" }]}
          >
            Timezone
          </ContextualMenu>
        </div>
        <div data-repeat-peer="table">
          <MachineTablePeer kind="repeating" />
        </div>
        <div data-repeating-row-guides="" aria-hidden="true" />
      </div>
    </section>
  );
}

function ProseListComparison() {
  return (
    <section>
      <h4>Native prose lists</h4>
      <Row useBodyBaseline>
        <Peer name="Heading 5">
          <h5>Release notes</h5>
        </Peer>
        <Peer name="Body text">
          <p>Release notes</p>
        </Peer>
        {(["ul", "ol"] as const).map((List) => (
          <Peer
            key={List}
            name={List === "ul" ? "Unordered list" : "Ordered list"}
            target="li, p"
            measure="lines"
          >
            <div className="editorial">
              <List start={List === "ol" ? 9 : undefined}>
                <li>Check the installed release.</li>
                <li>
                  Review the release notes and confirm each host is ready.
                  <ul>
                    <li>Ubuntu LTS</li>
                  </ul>
                </li>
                <li value={List === "ol" ? 12 : undefined}>Start setup.</li>
              </List>
              <p>Continue with setup.</p>
            </div>
          </Peer>
        ))}
      </Row>
    </section>
  );
}

export const RepeatingRows: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Compare the pitch of navigation, menu and table body rows."
      why="Rows touch and the group aligns their first baseline."
    >
      {(tier) => (
        <>
          <RowComparison tier={tier} />
          <Row>
            <Peer
              name="Accordion headers"
              target="summary"
              controlField="36rem"
            >
              <AccordionExample />
            </Peer>
          </Row>
          <details>
            <summary>Native prose lists and mixed DataTable rows</summary>
            <ProseListComparison />
            <MixedDataTable />
          </details>
        </>
      )}
    </BucketPage>
  ),
};
