import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion, type LinkComponentProps } from "@canonical/react-ds-global";
import { SelectInput } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  type CSSProperties,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-07-keylines",
  title: "Spacing buckets/Layout/Label continuation",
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

const panelInset = "var(--ds-spacing-inset-surface-panel-inline)";
const markGap = "var(--ds-spacing-mark)";
const bodySize = "var(--ds-typography-body-font-size)";
const listKeyline = `calc(${panelInset} + ${bodySize} + ${markGap})`;
const listStyle = {
  boxSizing: "border-box",
  fontSize: bodySize,
  inlineSize: "16rem",
  lineHeight: "var(--ds-typography-body-line-height)",
  marginBlock: 0,
  paddingInlineStart: listKeyline,
} satisfies CSSProperties;

function KeylineComparison({ canvas }: { readonly canvas: boolean }) {
  const [dir, setDir] = useState<Direction>("ltr");
  const directionId = useId();
  const language = dir === "rtl" ? "ar" : "en";
  const [updates, release, requirements, releaseLog] =
    dir === "rtl"
      ? [
          "تحقق من التحديثات المتاحة.",
          "اختر إصدارًا.",
          "تحقق من متطلبات الحزم.",
          "راجع سجل الإصدار.",
        ]
      : [
          "Check available updates.",
          "Choose a release.",
          "Check the package requirements.",
          "Review the release log.",
        ];
  const wrappedLabel =
    dir === "rtl"
      ? "راجع ملاحظات الإصدار قبل تحديث الأجهزة في مساحة العمل المشتركة."
      : "Review the release notes before updating machines in the shared workspace.";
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
        why="The parent’s start inset, mark column and mark gap set the shared label start. The text baseline is a separate vertical reference."
        controls={
          <div className="bucket-control-field">
            <label htmlFor={directionId}>Direction</label>
            <SelectInput
              id={directionId}
              value={dir}
              options={[
                { value: "ltr", label: "Left to right" },
                { value: "rtl", label: "Right to left" },
              ]}
              onChange={(event) =>
                setDir(event.currentTarget.value === "rtl" ? "rtl" : "ltr")
              }
            />
          </div>
        }
      >
        {(tier) => (
          <>
            <h3 className="h4">Horizontal label continuation</h3>
            <h4 className="h5">Disclosure title and nested text</h4>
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
            <h4 className="h5">Navigation labels</h4>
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
              <Peer
                measure="keyline"
                name="Unordered list"
                target=":scope > ul > li > span"
              >
                <ul lang={language} style={listStyle}>
                  <li>
                    <span>{updates}</span>
                  </li>
                  <li>
                    <span>{wrappedLabel}</span>
                  </li>
                </ul>
              </Peer>
              <Peer
                measure="keyline"
                name="Ordered list"
                target=":scope > ol > li > span"
              >
                <ol lang={language} start={9} style={listStyle}>
                  <li>
                    <span>{release}</span>
                  </li>
                  <li>
                    <span>{wrappedLabel}</span>
                    <ul>
                      <li>
                        <span>{requirements}</span>
                      </li>
                    </ul>
                  </li>
                </ol>
              </Peer>
              <Peer
                measure="keyline"
                name="Wider marker column for five-digit numbering"
                target=":scope > ol > li > span"
              >
                <ol
                  lang={language}
                  start={12345}
                  style={{
                    ...listStyle,
                    listStyleType: "arabic-indic",
                    paddingInlineStart: `calc(${panelInset} + 3.5em + ${markGap})`,
                  }}
                >
                  <li>
                    <span>{releaseLog}</span>
                  </li>
                </ol>
              </Peer>
            </Row>
            <h4 className="h5">ContextSwitcher box</h4>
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
            <h3 className="h4">Vertical baseline reference</h3>
            <p>
              The magenta ticks mark the same text baseline at two different
              inline starts. The optional pink grid repeats every{" "}
              {tier === "site" ? 8 : 4}px.
            </p>
            <Row layout="stack" dir={dir} useBodyBaseline>
              <Peer target="p > span">
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "var(--ds-spacing-group)",
                    paddingInlineStart: "var(--ds-spacing-item-inline)",
                  }}
                >
                  <p>
                    <span>Project</span>
                  </p>
                  <p>
                    <span>Overview</span>
                  </p>
                </div>
              </Peer>
            </Row>
          </>
        )}
      </BucketPage>
    </div>
  );
}

export const Keylines: Story = {
  name: "Examples",
  render: (_args, { viewMode }) => (
    <KeylineComparison canvas={viewMode === "story"} />
  ),
};
