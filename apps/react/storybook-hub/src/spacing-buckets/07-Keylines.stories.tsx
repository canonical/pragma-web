import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion, type LinkComponentProps } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, useMemo, useState } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-07-keylines",
  title: "Spacing buckets/07 Label continuation",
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

function Navigation({
  showContext = false,
}: {
  readonly showContext?: boolean;
}) {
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
            label: "Navigation",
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
      contextSwitcher={
        showContext
          ? {
              title: "Workspace",
              currentContext: context ?? contexts[0],
              contexts,
              onContextChange: setContext,
            }
          : undefined
      }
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
        rule="Label continuation aligns nested text to its parent’s text start."
        why="Add the parent’s start inset, mark column and mark gap. The vertical magenta line shows that shared text start. Horizontal pink guides show the baseline grid when enabled."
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
        {(tier) => (
          <>
            <h3 className="h5">Disclosure title and nested text</h3>
            <p>
              16px header inset + {tier === "site" ? 16 : 14}px chevron + 8px
              mark gap = {tier === "site" ? 40 : 38}px from the disclosure edge.
            </p>
            <Row layout="stack" dir={dir}>
              <Peer measure="keyline" target="summary .heading, .content > p">
                <Accordion style={{ inlineSize: "16rem" }}>
                  <Accordion.Item heading="Release notes" expanded>
                    <p className="p">Release details</p>
                  </Accordion.Item>
                </Accordion>
              </Peer>
            </Row>
            <h3 className="h5">Navigation labels</h3>
            <p>
              24px panel inset + {tier === "site" ? 16 : 14}px mark column + 8px
              mark gap = {tier === "site" ? 48 : 46}px from the rail edge. The
              group heading, Project, its children and Settings continue this
              start.
            </p>
            <Row layout="stack" dir={dir}>
              <Peer
                measure="keyline"
                target=".side-navigation-group-header, .side-navigation-label"
              >
                <Navigation />
              </Peer>
            </Row>
            <h3 className="h5">ContextSwitcher box</h3>
            <p>
              The box starts at the Workspace heading’s keyline. The value adds
              its own {tier === "site" ? 16 : 12}px field inset inside that
              edge.
            </p>
            <Row layout="stack" dir={dir}>
              <Peer
                measure="keyline"
                target=".side-navigation-context-switcher .side-navigation-group-header"
                edge=".side-navigation-context-switcher button"
              >
                <Navigation showContext />
              </Peer>
            </Row>
          </>
        )}
      </BucketPage>
    </div>
  );
}

export const Keylines: Story = {
  name: "07 Label continuation",
  render: (_args, { viewMode }) => (
    <KeylineComparison canvas={viewMode === "story"} />
  ),
};
