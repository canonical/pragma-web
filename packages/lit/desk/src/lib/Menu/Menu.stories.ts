import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./Menu.js";
import type { DeskItem, Presentation } from "./types.js";

const items: DeskItem[] = [
  { label: "Overview", url: "#overview" },
  {
    label: "All plans",
    url: "#plans",
    mode: "tree",
    items: [
      { label: "Tokens · Migration", url: "#migration" },
      { label: "Pragma · Components", url: "#components" },
    ],
  },
  { key: "work", label: "Desks", presentational: true },
  {
    key: "101",
    label: "Tokens",
    url: "#tokens",
    items: [
      {
        label: "Design",
        url: "#design",
        items: [
          { label: "Palette", url: "#palette" },
          { label: "Aliases", url: "#aliases" },
        ],
      },
      {
        label: "Plan",
        url: "#plan",
        items: [
          {
            label: "Migration",
            url: "#migration",
            items: [
              { label: "F8 · Color scale", url: "#f8" },
              { label: "F9 · Spacing units", url: "#f9" },
            ],
          },
        ],
      },
    ],
  },
  {
    key: "102",
    label: "Desks",
    url: "#desks",
    items: [
      { label: "Plan Chart", key: "PC", url: "#chart" },
      {
        label: "Studio",
        url: "#studio",
        mode: "drill",
        items: [{ label: "Motion frames", url: "#motion" }],
      },
    ],
  },
  {
    key: "103",
    label: "Pragma",
    url: "#pragma",
    items: [
      { label: "Components", url: "#components" },
      { label: "Visual Styles", url: "#visual" },
    ],
  },
  { key: "archive", label: "Archive", disabled: true },
];
const meta = {
  title: "Desk/Menu",
  component: "desk-menu",
  args: { presentation: "both", searchable: true },
  argTypes: {
    presentation: {
      control: "select",
      options: ["plain", "groups", "ids", "both"],
    },
  },
  render: ({ presentation, searchable, items: source }) => html`
<div style="height:100dvh"><desk-menu .items=${source ?? items} .presentation=${presentation} ?searchable=${searchable}>
 <span slot="title">Pragma Design System</span><span slot="footer">Made with Pragma Desk</span></desk-menu></div>`,
} satisfies Meta<{
  presentation: Presentation;
  searchable: boolean;
  items?: DeskItem[];
}>;
export default meta;
type Story = StoryObj<{
  presentation: Presentation;
  searchable: boolean;
  items?: DeskItem[];
}>;
export const Search: Story = {};
export const Plain: Story = {
  args: { presentation: "plain", searchable: false },
};
export const LongMenu: Story = {
  args: {
    items: Array.from({ length: 100 }, (_, i) => ({
      label: "Project " + (i + 1),
      key: String(i + 1).padStart(3, "0"),
      url: "#project" + i,
    })),
  },
};
