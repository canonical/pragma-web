import { InlineCode } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-inline-text-inset",
  title: "Spacing buckets/Insets/Inline text",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  { name: "One space · 0.229em", style: {} },
  {
    name: "Fixed · 4px",
    style: { "--inline-code-padding-inline": "4px" },
  },
  {
    name: "Quarter em · 0.25em",
    style: { "--_spacing-inline-text-inset-factor": 0.25 },
  },
  {
    name: "Two spaces · 0.458em",
    style: { "--_spacing-inline-text-inset-factor": 0.458 },
  },
];

export const InlineTextInset: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="InlineCode uses one Ubuntu Sans space at the surrounding text size."
      why="Compare how each inset looks around a short command and where a longer command wraps in prose."
    >
      {() => (
        <Row style={{ flexWrap: "wrap", inlineSize: "100%" }} useBodyBaseline>
          {options.map(({ name, style }) => (
            <Peer
              axis="inline"
              measure="inline"
              key={name}
              name={name}
              target=".inline-code"
            >
              <div style={{ inlineSize: "10.5rem", ...style } as CSSProperties}>
                <p>
                  Run <InlineCode>pwd</InlineCode> to check.
                </p>
                <p>
                  Run <InlineCode>apt install ubuntu-desktop</InlineCode> to add
                  the package.
                </p>
              </div>
            </Peer>
          ))}
        </Row>
      )}
    </BucketPage>
  ),
};
