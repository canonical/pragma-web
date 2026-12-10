import { Button, Tabs } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, bucketStory, inlineInset, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-02-action-inline",
  title: "Spacing buckets/Insets/Action inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActionInline: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Buttons and tabs use the action inset on both inline edges."
      why="Blue bands show padding. The Edit icon and its mark gap sit inside the action inset."
    >
      {(tier) => (
        <>
          <h3 className="h5">
            <code>spacing.inset.action.inline</code> ·{" "}
            {tier === "site" ? 16 : 12}px
          </h3>
          <Row layout="stack">
            <Peer {...inlineInset} name="Button">
              <Button>Save</Button>
            </Peer>
            <Peer {...inlineInset} name="Button with leading icon">
              <Button icon="edit">Edit</Button>
            </Peer>
            <Peer
              {...inlineInset}
              name="Active tab"
              target=".tabs-link[aria-current]"
            >
              <Tabs
                aria-label="Sections"
                currentUrl="#/overview"
                navigationRoot={{
                  key: "root",
                  items: [
                    { url: "#/overview", label: "Overview" },
                    { url: "#/reviews", label: "Reviews" },
                  ],
                }}
              />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
