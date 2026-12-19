import { DataViews, QueryInput } from "@canonical/dataviews-react";
import { Button, ContextualMenuItem, Tabs } from "@canonical/react-ds-global";
import { SelectInput } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import useMachineProvider from "../../../../../packages/react/dataviews/src/storybook/machines/hooks/useMachineProvider.js";
import { BucketPage, bucketStory, inlineInset, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-01-insets-01-02-action-inline",
  title: "Spacing buckets/01 Insets/01.02 Action inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function CompoundSearch() {
  const [value, setValue] = useState("Ubuntu");
  return (
    <QueryInput
      label="Search releases"
      value={value}
      onValueChange={setValue}
      clearLabel="Clear search"
      onClear={() => setValue("")}
    />
  );
}

function SearchField() {
  const provider = useMachineProvider();
  return (
    <DataViews provider={provider}>
      <DataViews.Search label="Search releases" placeholder="Ubuntu" />
    </DataViews>
  );
}

export const ActionInline: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Action labels use the action inset at a free edge."
      why="The action and field insets are equal."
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
          <Row>
            <Peer
              name="QueryInput · clear action"
              measure="inline"
              axis="inline"
              target=".query-input .field"
              controlField="20rem"
            >
              <CompoundSearch />
            </Peer>
            <Peer
              name="Select"
              measure="inline"
              axis="inline"
              target="select"
              controlField
            >
              <SelectInput
                aria-label="Release"
                options={[{ value: "ubuntu", label: "Ubuntu" }]}
                defaultValue="ubuntu"
              />
            </Peer>
            <Peer
              name="DataViews Search · live search"
              measure="inline"
              axis="inline"
              target="input[type=search]"
              controlField="20rem"
            >
              <SearchField />
            </Peer>
          </Row>
          <Row>
            <Peer
              name="Menu item"
              measure="inline"
              axis="inline"
              target=".contextual-menu-item"
            >
              <div role="menu" aria-label="Actions">
                <ContextualMenuItem
                  item={{
                    key: "open",
                    label: "Open",
                    depth: 0,
                    parentUrl: null,
                  }}
                  itemProps={{ role: "menuitem", tabIndex: -1 }}
                  onSelect={() => undefined}
                />
              </div>
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
