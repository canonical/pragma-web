import {
  createMemoryNavigation,
  type DataViewsMessages,
  type RowRecord,
  type SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  type ActivityProviderConfig,
  activityLabels,
  activityMapping,
  createActivitySource,
  createFailingActivitySource,
  createPendingActivitySource,
  useActivityProvider,
} from "../../../storybook/activities/index.js";
import {
  withAppScope,
  withFrame,
} from "../../../storybook/decorators/index.js";
import { RendererSwitch } from "../../common/RendererSwitch/index.js";
import {
  DataViews,
  DataViewsQueryBar,
  DataViewsSortPanel,
  DataViewsTable,
} from "../../pattern/DataViews/index.js";
import { DataViewsTimeline } from "../DataViews/common/DataViewsTimeline/index.js";
import Component from "./DataTimeline.js";
import type { DataTimelineProps, TimelineDecoration } from "./types.js";

const meta = {
  title: "_work_in_progress/DataViews/Renderers/DataTimeline",
  component: Component,
  decorators: [withAppScope, withFrame("48rem")],
  args: {
    label: "Review activity",
    dateTimeFormats: { timeZone: "UTC" },
  },
  // Each story supplies its own provider, mapping and callbacks.
  argTypes: {
    provider: { control: false },
    mapping: { control: false },
    decorate: { control: false },
    getRowLabel: { control: false },
    labels: { control: false },
    renderStatus: { control: false },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof Component>;

type StoryTimelineProps = Omit<
  DataTimelineProps<readonly SchemaFieldDefinition[]>,
  "provider" | "mapping"
> & { readonly config?: ActivityProviderConfig };

const decorateActivity = (row: RowRecord): TimelineDecoration => ({
  marker: {
    initials: String(row["actorName"])
      .split(" ")
      .map((part) => part.charAt(0))
      .join(""),
  },
  ...(row["kind"] === "rejection" ? { criticality: "error" as const } : {}),
  ...(row["kind"] === "approval"
    ? { customContent: <em>Ready to merge</em> }
    : {}),
});

function ReviewTimeline({
  config,
  ...props
}: StoryTimelineProps): ReactElement {
  const provider = useActivityProvider(config);
  return (
    <Component
      labels={activityLabels}
      {...props}
      provider={provider}
      mapping={activityMapping}
    />
  );
}

/**
 * The review log of a merge proposal, newest first as the source orders it,
 * collapsed below its first eight events. The timeline draws events and
 * nothing else: filters and order come from the parts placed beside it.
 */
export const Default: Story = {
  render: (args) => <ReviewTimeline {...args} />,
};

/** Every event shown: a log short enough to need no collapsing. */
export const Expanded: Story = {
  render: (args) => <ReviewTimeline {...args} />,
  args: { expansion: false },
};

/** Collapsed between its first and last events, revealing the middle from below. */
export const CollapsedInTheMiddle: Story = {
  render: (args) => <ReviewTimeline {...args} />,
  args: { expansion: { method: "middle", initialVisible: 6, step: 3 } },
};

/**
 * A log longer than its page: the source answers six events at a time.
 * Once the page shows whole, show more grows the window by one step from
 * the first event, so the events shown stay in place and the next ones join
 * them; the strip counts every event still hidden, past the page too.
 */
export const PastThePage: Story = {
  render: (args) => (
    <ReviewTimeline
      {...args}
      config={{
        navigation: createMemoryNavigation({ params: "size=6" }),
      }}
    />
  ),
  args: { expansion: { initialVisible: 6, step: 6 } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("18 hidden")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Show 6 more" }));
    await expect(await canvas.findByText("12 hidden")).toBeInTheDocument();
  },
};

/** The date leading each marker, and markers of two sizes: large where a reviewer's run starts. */
export const LeadingDates: Story = {
  render: (args) => <ReviewTimeline {...args} />,
  args: { dateTimePosition: "leading", markerCombination: "large-small" },
};

/**
 * Each event decorated from its record: the reviewer's initials on the
 * marker, a rejection marked negative, and an approval carrying custom
 * content beneath it.
 */
export const Decorated: Story = {
  render: (args) => <ReviewTimeline {...args} decorate={decorateActivity} />,
};

/**
 * A trailing node, always last: the connector line runs on from the last
 * event to it.
 */
export const WithTrailing: Story = {
  render: (args) => (
    <ReviewTimeline
      {...args}
      expansion={false}
      trailing={<p className="ds">Proposal opened on 1 September 2026</p>}
    />
  ),
};

/**
 * Each event drawn by the caller through `renderItem`, from the event and its
 * context: here a compact line naming the marker size each would have.
 */
export const CustomRendering: Story = {
  render: (args) => (
    <ReviewTimeline
      {...args}
      renderItem={(item, { markerSize, index }) => (
        <p className="ds">
          {`${index + 1}. ${item.description ?? item.id} (${markerSize})`}
        </p>
      )}
    />
  ),
};

function CountedTimeline(props: StoryTimelineProps): ReactElement {
  const [count, setCount] = useState(0);
  return (
    <>
      <p className="ds">{`${count} reported`}</p>
      <ReviewTimeline
        {...props}
        onVisibleItemsChange={(visible) => {
          setCount(visible.length);
        }}
      />
    </>
  );
}

/** The page's events reported to the caller whenever they change. */
export const ReportingTheEvents: Story = {
  render: (args) => <CountedTimeline {...args} />,
};

/** A request the source has not answered: the core's pending status, busy. */
export const Loading: Story = {
  render: (args) => (
    <ReviewTimeline
      {...args}
      config={{ source: createPendingActivitySource }}
    />
  ),
};

/** A request the source failed: the core's status says why. */
export const Failed: Story = {
  render: (args) => (
    <ReviewTimeline
      {...args}
      config={{ source: createFailingActivitySource }}
    />
  ),
};

/** A log holding nothing. */
export const Empty: Story = {
  render: (args) => (
    <ReviewTimeline
      {...args}
      config={{ source: () => createActivitySource([]) }}
    />
  ),
};

function TimelineOrTable({
  messages,
}: {
  readonly messages?: Partial<DataViewsMessages> | undefined;
}): ReactElement {
  const provider = useActivityProvider();
  return (
    <DataViews
      provider={provider}
      labels={activityLabels}
      {...(messages === undefined ? {} : { messages })}
    >
      <RendererSwitch
        label="Show review activity as"
        renderers={[
          {
            id: "timeline",
            label: "Timeline",
            content: (
              <DataViewsTimeline
                mapping={activityMapping}
                label="Review activity"
                selectable
                dateTimeFormats={{ timeZone: "UTC" }}
              />
            ),
          },
          {
            id: "table",
            label: "Table",
            content: (
              <DataViewsTable
                columns={[
                  { id: "at", header: "Date" },
                  { id: "actorName", header: "Reviewer" },
                  { id: "kind", header: "Activity" },
                  { id: "summary", header: "Summary" },
                ]}
                label="Review activity, as a table"
                selectable
                getRowLabel={(row: RowRecord) => String(row["summary"])}
              />
            ),
          },
        ]}
      />
    </DataViews>
  );
}

/**
 * The timeline beside a table over one root: one query, one page and one
 * selection. An event selected on the timeline stays selected in the table,
 * and choosing a renderer asks the source for nothing.
 */
export const BesideATable: Story = {
  render: (args) => (
    <TimelineOrTable
      {...(args.messages === undefined ? {} : { messages: args.messages })}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = await canvas.findAllByRole("checkbox", {
      name: /^Select .* revision /u,
    });
    await userEvent.click(first as HTMLElement);
    const choice = canvas.getByRole("group", {
      name: "Show review activity as",
    });
    await userEvent.click(
      within(choice).getByRole("button", { name: "Table" }),
    );
    const [inTable] = await canvas.findAllByRole("checkbox", {
      checked: true,
    });
    await expect(inTable).toBeInTheDocument();
  },
};

function UnderTheBar({
  messages,
}: {
  readonly messages?: Partial<DataViewsMessages> | undefined;
}): ReactElement {
  const provider = useActivityProvider();
  return (
    <DataViews
      provider={provider}
      labels={activityLabels}
      {...(messages === undefined ? {} : { messages })}
    >
      <DataViewsQueryBar quickFilters={["actor", "kind"]} />
      <DataViewsSortPanel />
      <DataViewsTimeline
        mapping={activityMapping}
        label="Review activity"
        dateTimeFormats={{ timeZone: "UTC" }}
      />
      <DataViewsTable
        columns={[
          { id: "at", header: "Date" },
          { id: "actorName", header: "Reviewer" },
          { id: "summary", header: "Summary" },
        ]}
        label="Review log"
      />
    </DataViews>
  );
}

/**
 * The timeline under the shared query bar and sort panel, beside a table in
 * the same root. A reviewer chosen once in the bar narrows both; "Reverse" in
 * the sort panel turns the log from newest first to oldest first in both.
 * Without scripts, each choice is a link to the query it leads to.
 */
export const UnderTheSharedBar: Story = {
  name: "Under the shared bar",
  render: (args) => (
    <UnderTheBar
      {...(args.messages === undefined ? {} : { messages: args.messages })}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const timeline = await canvas.findByRole("region", {
      name: "Review activity",
    });
    await userEvent.click(
      await canvas.findByRole("button", { name: "Reviewer" }),
    );
    await userEvent.click(
      // The panel is a popover in the top layer, outside the canvas.
      await within(canvasElement.ownerDocument.body).findByRole("checkbox", {
        hidden: true,
        name: /Chen Wei/u,
      }),
    );
    await waitFor(() =>
      expect(within(timeline).queryByText("Ana Lima")).toBeNull(),
    );
    const table = canvas.getByRole("table", { name: "Review log" });
    await expect(within(table).queryByText("Ana Lima")).toBeNull();
  },
};
