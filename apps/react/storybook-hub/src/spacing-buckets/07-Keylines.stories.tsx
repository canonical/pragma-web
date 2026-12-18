import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AccordionExample,
  CollapsedMAASNavigation,
  MAASNavigation,
} from "./componentStories.js";
import { BucketPage, bucketStory, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-07-keylines",
  title: "Spacing buckets/Layout/07 Composite spacing",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const listVariants: {
  name: string;
  start?: number;
  reversed?: boolean;
  type?: "a" | "A" | "i" | "I";
}[] = [
  { name: "Countdown · starts at 3", start: 3, reversed: true },
  { name: "Countdown · counts items", reversed: true },
  { name: "Lowercase letters", type: "a" },
  { name: "Uppercase letters", type: "A" },
  { name: "Lowercase Roman numerals", type: "i" },
  { name: "Uppercase Roman numerals", type: "I" },
];

export const Keylines: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="The leading mark and its gap set the shared text line."
      why="The vertical guide marks the center of the leading column. Compare the Accordion chevrons, top-level bullets, and navigation marks against it. Nested bullets are indented, and the RTL example mirrors the leading edge."
    >
      {(tier) => (
        <Row layout="stack" compositeMarkGuide>
          <Peer measure="none" name="Accordion" controlField="36rem">
            <AccordionExample />
          </Peer>
          <Peer name="Unordered list" measure="none" controlField="22rem">
            <div className="editorial">
              <ul>
                <li>Check available updates.</li>
                <li>
                  Review the release notes and confirm that each host is ready
                  before applying updates.
                  <ul>
                    <li>Choose a release.</li>
                  </ul>
                </li>
              </ul>
            </div>
          </Peer>
          <Peer name="Ordered list" measure="none">
            <div className="editorial">
              <ol start={9}>
                <li>Check available updates.</li>
                <li>Choose a release.</li>
                <li value={99}>Read the release notes.</li>
              </ol>
            </div>
          </Peer>
          {listVariants.map(({ name, start, reversed, type }) => (
            <Peer key={name} name={name} measure="none">
              <div className="editorial">
                <ol start={start} reversed={reversed} type={type}>
                  <li>Check available updates.</li>
                  <li>Choose a release.</li>
                  <li>Read the release notes.</li>
                </ol>
              </div>
            </Peer>
          ))}
          <Peer
            name="MAAS · expanded"
            measure="none"
            gridReference=".side-navigation-label"
          >
            <DesktopFrame title="Expanded MAAS" className={tier} rail>
              <MAASNavigation />
            </DesktopFrame>
          </Peer>
          <Peer name="MAAS · collapsed" measure="none">
            <DesktopFrame title="Collapsed MAAS" className={tier} rail>
              <CollapsedMAASNavigation />
            </DesktopFrame>
          </Peer>
          <Peer
            name="Selected navigation row · no leading icon"
            measure="none"
            gridReference=".side-navigation-label"
          >
            <DesktopFrame
              title="Selected navigation row without an icon"
              className={tier}
              storyId="app-components-sidenavigation-item--active"
              blockSize="3rem"
              rail
            />
          </Peer>
          <Peer
            name="SideNavigation with ContextSwitcher · expand Policies to see nested rows"
            measure="none"
            gridReference=".side-navigation-label"
          >
            <DesktopFrame
              title="SideNavigation with ContextSwitcher"
              className={tier}
              storyId="app-components-sidenavigation--with-context-switcher"
              blockSize="48rem"
              rail
            />
          </Peer>
          <Peer name="Ordered list · RTL, mirrored leading edge" measure="none">
            <div className="editorial">
              <ol dir="rtl" lang="ar-u-nu-arab" start={98}>
                <li>تحقق من التحديثات المتاحة.</li>
                <li>اختر إصدارًا.</li>
              </ol>
            </div>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};

// Keep the original deep link while showing only Examples in the sidebar.
export const Proposed: Story = {
  ...Keylines,
  name: "Examples",
  tags: ["!dev", "!autodocs"],
};
