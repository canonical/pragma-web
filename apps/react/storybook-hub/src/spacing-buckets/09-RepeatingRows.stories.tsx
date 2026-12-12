import { SideNavigation } from "@canonical/react-ds-app";
import { Button, ContextualMenuItem } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  endPhase,
  MachineTablePeer,
  MixedDataTable,
  rowPadding,
  startPhase,
} from "./MixedDataTable.js";
import {
  BucketPage,
  bucketStory,
  Peer,
  Row,
  singleGroupNavigation,
  type Tier,
} from "./measure.js";

const meta = {
  id: "spacing-buckets-09-repeating-rows",
  title: "Spacing buckets/Layout/Repeating rows",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const rowLabels = ["Overview", "Machines", "Networks", "Storage", "Settings"];
const menuLabels = [
  "View details",
  "Edit configuration",
  "Edit tags",
  "Restart",
  "Delete",
];
function MenuRows() {
  const [active, setActive] = useState(0);
  return (
    <div
      aria-hidden="false"
      aria-label="Contextual menu"
      role="menu"
      className="ds contextual-menu__surface"
      style={{ position: "static" }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        const step = event.key === "ArrowUp" ? -1 : 1;
        event.preventDefault();
        const rows = event.currentTarget.querySelectorAll<HTMLElement>(
          ".contextual-menu-item",
        );
        rows[(active + step + rows.length) % rows.length]?.focus();
      }}
    >
      {menuLabels.map((label, index) => (
        <ContextualMenuItem
          key={label}
          item={{ key: label, label, depth: 0, parentUrl: null }}
          itemProps={{
            role: "menuitem",
            tabIndex: index === active ? 0 : -1,
            onFocus: () => setActive(index),
            style: { "--ds-control-seat-padding-block": rowPadding },
          }}
          onSelect={() => undefined}
        />
      ))}
    </div>
  );
}

function RowComparison({ tier }: { readonly tier: Tier }) {
  return (
    <section
      aria-labelledby={`repeating-rows-${tier}`}
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) {
          event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      }}
    >
      <h3 className="h5" id={`repeating-rows-${tier}`}>
        Repeating rows
      </h3>
      <style>{`
        /* Keep the specimen in its peer when the app shell would go fullscreen. */
        @media (width < 620px) {
          [data-repeating-nav] {
            position: relative;
            inset: auto;
            z-index: auto;
            inline-size: var(--sidenav-rail-inline-size);
          }
        }
        [data-repeating-nav] > .side-navigation-header {
          display: none;
        }
        [data-repeating-nav] .side-navigation-group > .list {
          padding-block: ${startPhase} ${endPhase};
        }
        [data-repeating-nav] .side-navigation-label {
          --ds-control-seat-padding-block: ${rowPadding};
          --ds-control-seat-margin-block-end: 0px;
        }
      `}</style>
      <Row useBodyBaseline>
        <Peer
          name="Side Navigation"
          target=".side-navigation-label"
          measure="lines"
        >
          <SideNavigation
            data-repeating-nav=""
            className="spacing-control-group"
            style={{ blockSize: "auto" }}
            defaultExpanded
            keyboardShortcut={false}
            currentUrl="#machines"
            root={singleGroupNavigation(
              rowLabels.map((label) => ({
                label,
                url: `#${label.toLowerCase()}`,
              })),
            )}
          />
        </Peer>
        <Peer name="ContextualMenu" target=".label" measure="lines">
          <MenuRows />
        </Peer>
        <MachineTablePeer kind="repeating" />
        <Peer name="Standalone button" target="button">
          <Button importance="secondary">Edit</Button>
        </Peer>
      </Row>
    </section>
  );
}

function ProseListComparison() {
  return (
    <section>
      <h4>Prose lists</h4>
      <Row useBodyBaseline style={{ flexWrap: "wrap", inlineSize: "100%" }}>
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
            <div style={{ maxInlineSize: "14rem" }}>
              <List
                className="ds spacing-text-seat"
                data-prose-markers=""
                start={List === "ol" ? 9 : undefined}
              >
                <li>Check the installed release.</li>
                <li>
                  Review the release notes and confirm each host is ready.
                  <ul data-prose-markers="">
                    <li>Ubuntu LTS</li>
                  </ul>
                </li>
                <li value={List === "ol" ? 123 : undefined}>Start setup.</li>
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
      rule="Compare navigation, menu and table rows with a standalone button."
      why="The proposed rows have equal padding above and below each label. The first row sets the baseline for the group, and adjacent rows touch."
    >
      {(tier) => (
        <>
          <RowComparison tier={tier} />
          <ProseListComparison />
          <MixedDataTable />
        </>
      )}
    </BucketPage>
  ),
};
