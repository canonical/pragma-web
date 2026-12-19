import { InlineCode } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-01-insets-01-05-inline-text",
  title: "Spacing buckets/01 Insets/01.05 Inline text",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const InlineTextInset: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="InlineCode uses a 0.25rem inset on each inline edge."
      why="The inset stays the same in short commands and wrapped prose."
    >
      {() => (
        <Row useBodyBaseline>
          <Peer
            axis="inline"
            measure="inline"
            name="Inline code in prose"
            target=".inline-code"
            controlField="10.5rem"
          >
            <p>
              Run <InlineCode>pwd</InlineCode> to check.
            </p>
            <p>
              Run <InlineCode>apt install ubuntu-desktop</InlineCode> to add the
              package.
            </p>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
