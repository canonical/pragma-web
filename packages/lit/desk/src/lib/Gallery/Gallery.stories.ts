import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import {
  board,
  drawings,
  slide,
  taskDetail,
  wideBoard,
} from "../MotionFrame/todo.example.js";
import "../Frame/Frame.js";
import "../MotionFrame/MotionFrame.js";
import "./Gallery.js";
import type Component from "./Gallery.js";

const meta = {
  title: "Desk/Gallery",
  component: "desk-gallery",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    layout: { control: "radio", options: ["pairs", "wall", "study"] },
  },
  render: ({ layout }) => html`<desk-gallery .layout=${layout}>
    <desk-frame id="C1" width="360">
      ${board()}
      <strong slot="caption">The fourth row</strong>
      <p slot="notes">The shaded band marks the bakery pickup.</p>
    </desk-frame>
    <desk-motion-frame id="C1-D9" .scene=${slide}>
      ${drawings()}
      <strong slot="caption">Sliding a row away</strong>
      <p slot="notes">Press play. Follow the fourth row as it leaves the list.</p>
    </desk-motion-frame>
    <desk-frame id="D9" width="360">
      ${board(true)}
      <strong slot="caption">A way back</strong>
      <p slot="notes">Undo sits where the completed task used to be.</p>
    </desk-frame>
    <desk-frame id="F1" width="390">
      ${taskDetail()}
      <strong slot="caption">Pickup details</strong>
      <p slot="notes">The order number is one step away from the list.</p>
    </desk-frame>
    <desk-frame id="C9">
      <iframe title="Wide task list" width="1120" height="445" .srcdoc=${wideBoard}></iframe>
      <strong slot="caption">The desktop list</strong>
      <p slot="notes">The pickup details stay beside the selected task.</p>
    </desk-frame>
  </desk-gallery>`,
} satisfies Meta<Component>;
export default meta;
type Story = StoryObj<Component>;

/** Change layout in Controls while the scene is paused on the second state. */
export const MixedCollection: Story = { args: { layout: "pairs" } };
/** Put several works in view at once. */
export const Wall: Story = { args: { layout: "wall" } };
/** Reserve each row for one work and its legend. */
export const Study: Story = { args: { layout: "study" } };
