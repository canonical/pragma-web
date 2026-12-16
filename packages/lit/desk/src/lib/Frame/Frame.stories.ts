import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { board, wideBoard } from "../MotionFrame/todo.example.js";
import "./Frame.js";
import type Component from "./Frame.js";

const meta = {
  title: "Desk/Frame",
  component: "desk-frame",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<Component>;
export default meta;
type Story = StoryObj<Component>;

/** A fixed-width reading surface with a natural height and a citable reference. */
export const Annotated: Story = {
  render: () => html`<desk-frame id="C1" width="360">
    ${board()}
    <strong slot="caption">Saturday errands</strong>
    <ol slot="notes"><li>The shaded band marks row four.</li><li>The actions stay with the selected task.</li></ol>
  </desk-frame>`,
};

/** The author supplies the iframe dimensions once. Reduce the canvas width and compare the size of the caption. */
export const WideViewport: Story = {
  render: () => html`<desk-frame id="C9">
    <iframe title="Task list on a desktop" width="1120" height="445" .srcdoc=${wideBoard}></iframe>
    <strong slot="caption">A wider task list</strong>
    <p slot="notes">The selected task and its due date are visible at the same time.</p>
  </desk-frame>`,
};

/** Inline HTML stays editable and flows to its natural height. */
export const Terminal: Story = {
  render: () => html`<desk-frame id="T1" width="480">
    <pre style="background:#182225;color:#fafafa;white-space:pre-wrap;padding:24px;margin:0">$ ls -1 drawings
list.html
completed.html
task.html</pre>
    <span slot="caption">Each drawing lives in its own HTML file.</span>
  </desk-frame>`,
};
