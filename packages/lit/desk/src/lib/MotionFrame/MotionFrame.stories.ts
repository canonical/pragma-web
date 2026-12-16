import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { expect, userEvent, within } from "storybook/test";
import { drawings, slide } from "./todo.example.js";
import "./MotionFrame.js";
import type Component from "./MotionFrame.js";

const meta = {
  title: "Desk/MotionFrame",
  component: "desk-motion-frame",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: { autoplay: false },
  argTypes: { autoplay: { control: "boolean" } },
} satisfies Meta<Component>;
export default meta;
type Story = StoryObj<Component>;

/** Start the clip, scrub its timeline or use the frame buttons. The legend stays in place. */
export const SlidingARow: Story = {
  render: ({
    autoplay,
  }) => html`<desk-motion-frame id="C1-D9" .scene=${slide} ?autoplay=${autoplay}>
    ${drawings()}
    <strong slot="caption">Sliding a row away</strong>
    <p slot="notes">Follow the fourth task. Where would you look for Undo?</p>
  </desk-motion-frame>`,
  play: async ({ canvasElement }) => {
    const clip = canvasElement.querySelector("desk-motion-frame");
    if (!clip) throw new Error("Missing scene");
    await clip.updateComplete;
    if (clip.autoplay) return;
    const player =
      clip.shadowRoot?.querySelector<HTMLElement>('[part="player"]');
    if (!player) throw new Error("Missing player");
    const controls = within(player);
    await userEvent.click(controls.getByRole("button", { name: "Next frame" }));
    await expect(controls.getByText("Undo")).toBeVisible();
    await userEvent.click(
      controls.getByRole("button", { name: "Previous frame" }),
    );
    await expect(
      controls.getByText("The bakery pickup is selected."),
    ).toBeVisible();
  },
};

/** Keep a scene and its snapshots together in ordinary HTML. */
export const InlineCast: Story = {
  render: () => html`<desk-motion-frame id="check">
    <div data-frame="unread"><p style="padding:16px">2 unread replies</p></div>
    <div data-frame="read"><p style="padding:16px">All caught up</p></div>
    <script type="application/json">
      {"id":"read","title":"Mark as read","steps":[{"frame":"unread","hold":1500},{"frame":"read","hold":1800}]}
    </script>
    <span slot="caption">Before and after reading the replies.</span>
  </desk-motion-frame>`,
};
