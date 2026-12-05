import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion, type LinkComponentProps } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, useMemo, useState } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/07 Keylines",
  ...bucketStory,
  parameters: {
    ...bucketStory.parameters,
    docs: { story: { inline: false, iframeHeight: "640px" } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;
type Direction = "ltr" | "rtl";

const contexts = [
  { key: "team", name: "Team workspace", description: "Shared projects" },
  { key: "personal", name: "Personal workspace", description: "Your projects" },
];

function Navigation() {
  const [context, setContext] = useState(contexts[0]);
  const [currentUrl, setCurrentUrl] = useState("#overview");
  const Link = useMemo(
    () =>
      function FixtureLink({ href, ...props }: LinkComponentProps) {
        return (
          <a
            {...props}
            href={href}
            onClick={(event) => {
              if (!href) return;
              event.preventDefault();
              setCurrentUrl(href);
            }}
          />
        );
      },
    [],
  );

  return (
    <SideNavigation
      className="spacing-bucket-keyline-rail"
      defaultExpanded
      keyboardShortcut={false}
      currentUrl={currentUrl}
      LinkComponent={Link}
      root={{
        key: "root",
        items: [
          {
            key: "group",
            items: [
              {
                key: "project",
                label: "Project",
                icon: "folder",
                items: [
                  { url: "#overview", label: "Overview" },
                  { url: "#releases", label: "Releases" },
                ],
              },
              { key: "markless", label: "Settings" },
            ],
          },
        ],
      }}
      contextSwitcher={{
        title: "Workspace",
        currentContext: context ?? contexts[0],
        contexts,
        onContextChange: setContext,
      }}
    />
  );
}

function KeylineComparison({ canvas }: { readonly canvas: boolean }) {
  const [dir, setDir] = useState<Direction>("ltr");
  useLayoutEffect(() => {
    if (!canvas) return;
    // The portalled ContextSwitcher reads its logical start from the document.
    const root = document.documentElement;
    const previous = root.dir;
    root.dir = dir;
    return () => {
      root.dir = previous;
    };
  }, [canvas, dir]);
  return (
    <div dir="ltr">
      <BucketPage
        rule="A nested label starts on its parent’s text keyline."
        why="The pink line joins the disclosure title and its content. In navigation, the select box edge meets the label keyline. The active bar sits against the rail edge and the active fill stays inside the inset row."
        controls={
          <label>
            Direction{" "}
            <select
              value={dir}
              onChange={(event) =>
                setDir(event.currentTarget.value === "rtl" ? "rtl" : "ltr")
              }
            >
              <option value="ltr">Left to right</option>
              <option value="rtl">Right to left</option>
            </select>
          </label>
        }
      >
        {() => (
          <>
            <Row layout="stack" dir={dir}>
              <Peer
                name="Accordion title and nested text"
                measure="keyline"
                target="summary .heading, .content > p"
              >
                <Accordion style={{ inlineSize: "16rem" }}>
                  <Accordion.Item heading="Release notes" expanded>
                    <p className="p">Release details</p>
                  </Accordion.Item>
                </Accordion>
              </Peer>
            </Row>
            <Row layout="stack" dir={dir}>
              <Peer
                name="SideNavigation · click Overview or Releases to move the active bar and fill"
                measure="keyline"
                target=".side-navigation-label"
                edge=".side-navigation-context-switcher button"
              >
                <Navigation />
              </Peer>
            </Row>
          </>
        )}
      </BucketPage>
    </div>
  );
}

export const Keylines: Story = {
  name: "07 Keylines",
  render: (_args, { viewMode }) => (
    <KeylineComparison canvas={viewMode === "story"} />
  ),
};
