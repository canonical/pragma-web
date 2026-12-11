import type { Meta, StoryObj } from "@storybook/react-vite";
import { LensSite } from "../../../../testing/lensSite.js";
import Component from "./EntityList.js";

const meta = {
  title: "Lenses/EntityLens/EntityList",
  component: Component,
  render: (_args, { parameters }) => (
    <div className="grid intrinsic">
      <LensSite url={parameters.url as string} />
    </div>
  ),
  args: {
    name: "notes",
    label: "Notes",
    classId: "ex:Note",
    search: { after: undefined, before: undefined },
  },
  parameters: { url: "/notes" },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The first page of a class with more things than a page holds. */
export const FirstPage: Story = {};

/** The last page, reached by its link. */
export const LastPage: Story = { parameters: { url: "/notes?after=100" } };

/** A class with a few things, on one page. */
export const OnePage: Story = { parameters: { url: "/components" } };

/** A class with nothing yet. */
export const Empty: Story = { parameters: { url: "/stages" } };

/** A class the graph does not have. */
export const MissingClass: Story = { parameters: { url: "/missing" } };
