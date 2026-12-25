import { describe, expect, it } from "vitest";
import readArgNames from "./readArgNames.js";

describe("readArgNames", () => {
  it("joins the meta's names and each story's own", () => {
    const source = `
      const meta = { args: { label: "Machines" } } satisfies Meta;
      export default meta;
      export const Default: Story = {};
      export const Sized: Story = { args: { sizes, label: "All" } };
    `;
    expect(readArgNames(source, ["Default", "Sized"])).toEqual({
      Default: ["label"],
      Sized: ["label", "sizes"],
    });
  });

  it("reads a story written as a function, and the args it is given after", () => {
    const source = `
      const meta = { args: { label: "Machines" } };
      export const Plain: StoryFn = () => <p />;
      export const Sized: StoryFn = (args) => <Table {...args} />;
      Sized.args = { sizes: [5] };
    `;
    expect(readArgNames(source, ["Plain", "Sized"])).toEqual({
      Plain: ["label"],
      Sized: ["label", "sizes"],
    });
  });

  it.each([
    ["a story spread from another", "{ ...Default }"],
    ["args spread from another's", "{ args: { ...Default.args } }"],
    ["args held elsewhere", "{ args }"],
    ["a story a function makes", "createStory()"],
  ])("refuses %s, whose names it cannot see", (_what, story) => {
    const source = `const meta = {}; export const Odd: Story = ${story};`;
    expect(() => readArgNames(source, ["Odd"])).toThrow(/the story "Odd"/);
  });
});
