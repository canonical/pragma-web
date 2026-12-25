import type { ArgTypes, Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent } from "storybook/test";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import {
  withAppScope,
  withRightToLeft,
} from "../../../../storybook/decorators/index.js";
import {
  describeOption,
  findFramedPage,
  queryDeep,
  renderWithoutScripts,
  showBlockCode,
} from "../../../../storybook/index.js";
import {
  renderStatusWords,
  renderTagWords,
  STATUSES,
} from "../../../../storybook/words/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderFilterOptions from "./renderFilterOptions.js";
import renderFilterOptionsGrid from "./renderFilterOptionsGrid.js";

/** What the block is: a function has no docs data of its own to read. */
const INTRODUCTION = `Filter options show one filter's values as words, beside its name, for a filter of few values. Each word is a link where it has an address, so it works before scripts run; the word that applies is marked current. With one word at a time, they behave as a radio group whose first word is usually "All"; with several, as checkboxes. While something applies, the name carries the host's words for it and the mark of its condition, and an excluded value shows the exclusion mark. Unlike a filter button, the values show without opening anything. Unlike a chip, a word offers a value rather than standing for one applied. Several filters line up in a grid, one per line.

Private: \`ds-data-views-query-bar\` draws it from the template function \`renderFilterOptions\`, and no entry of the package exports it. Its options below are what the bar gives it.`;

/** The options of one filter's words, with no control: their host gives each. */
const OPTIONS = {
  id: describeOption(
    "string",
    "The group's id, its own in its shadow root: its label's is spelled from it.",
    { required: true },
  ),
  label: describeOption(
    "string",
    "The filter's name, shown before its words.",
    { required: true },
  ),
  options: describeOption(
    "readonly { value: string; label: string; current?: boolean; excludedLabel?: string; count?: string; href?: string; control?: string; onSelect?: () => void }[]",
    'The words, in order. With an `href` a word is a link; without one it is a button once scripts run, and plain text before. `current` marks what applies, `excludedLabel` names a value the query leaves out, such as "broken, excluded", and `count` follows the word.',
    { required: true },
  ),
  multiple: describeOption(
    "boolean",
    "Whether several words apply at once, as checkboxes do. A button then says it is pressed; with one word at a time, it is the current one.",
    { initial: "false" },
  ),
  condition: describeOption(
    '"inclusion" | "exclusion" | "match" | "range" | "presence"',
    "The condition of what applies to the filter; its mark shows after the name while `appliedLabel` says what applies.",
  ),
  appliedLabel: describeOption(
    "string",
    `The words for what applies, such as "none of 2", from the host's messages: the group's name carries them after the label.`,
  ),
  scripted: describeOption(
    "boolean",
    "Whether scripts run the host: false where a server draws it, and in the drawing that takes over its page.",
    { required: true },
  ),
} satisfies Required<ArgTypes<Parameters<typeof renderFilterOptions>[0]>>;

const meta = {
  title: "components/FilterOptions",
  tags: ["experimental"],
  decorators: [withAppScope],
  argTypes: OPTIONS,
  parameters: { docs: { description: { component: INTRODUCTION } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** One status at a time, after "All", as a story's code spells it. */
const spellStatusWords = (current: string | null): string =>
  `renderFilterOptions({
  id: "status",
  label: "Status",
  scripted: true,
  options: [
    { value: "", label: "All", current: ${String(current === null)}, onSelect: clear },
${STATUSES.map(
  ({ value, count }) =>
    `    { value: "${value}", label: "${value}", count: "${count}", current: ${String(value === current)}, onSelect: () => choose("${value}") },`,
).join("\n")}
  ],
})`;

/** Several tags at once, as a story's code spells them. */
const TAG_WORDS = `renderFilterOptions({
  id: "tags",
  label: "Tags",
  multiple: true,
  scripted: true,
  options: ["ex-gpu", "ex-nvme", "ex-ssd"].map((tag) => ({
    value: tag,
    label: tag,
    current: tags.includes(tag),
    onSelect: () => toggle(tag),
  })),
})`;

/**
 * One value at a time: choosing a word makes it current, and "All" clears
 * the filter. Each count follows its word.
 */
export const Single: Story = {
  parameters: showBlockCode(spellStatusWords(null)),
  render: () => renderBlock((context) => renderStatusWords(context)),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^ready\s?,\s?4$/ }),
    );
    await expect(
      canvas.getByRole("button", { name: /^ready\s?,\s?4$/ }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      canvas.getByRole("button", { name: "All" }),
    ).not.toHaveAttribute("aria-current");
  },
};

/** Several values at once: each word toggles, and says it is pressed. */
export const Multiple: Story = {
  parameters: showBlockCode(TAG_WORDS),
  render: () => renderBlock(renderTagWords),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "ex-ssd" }));
    await expect(
      canvas.getByRole("button", { name: "ex-gpu" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("button", { name: "ex-ssd" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** The current word stands out by weight as well as colour. */
export const Current: Story = {
  parameters: showBlockCode(spellStatusWords("deployed")),
  render: () =>
    renderBlock((context) => renderStatusWords(context, "deployed")),
};

/**
 * With an address, each word is a link to the query with its condition set
 * or removed, so it works before scripts run.
 */
export const Links: Story = {
  parameters: showBlockCode(`renderFilterOptions({
  id: "status",
  label: "Status",
  scripted: true,
  options: [
    { value: "", label: "All", current: false, href: "?" },
    { value: "deployed", label: "deployed", count: "12", current: true, href: "?status=deployed" },
    { value: "ready", label: "ready", count: "4", current: false, href: "?status=ready" },
    { value: "broken", label: "broken", count: "1", current: false, href: "?status=broken" },
  ],
})`),
  render: () =>
    renderBlock(({ scripted }) =>
      renderFilterOptions({
        id: "status",
        label: "Status",
        scripted,
        options: [
          { value: "All", label: "All", current: false, href: "?" },
          ...STATUSES.map(({ value, count }) => ({
            value,
            label: value,
            count,
            current: value === "deployed",
            href: `?status=${value}`,
          })),
        ],
      }),
    ),
};

/**
 * Before scripts run, with no address to lead to: the words are text, the
 * current one still marked, and they work once scripts run.
 */
export const Inert: Story = {
  parameters: showBlockCode(
    spellStatusWords("ready").replace("scripted: true", "scripted: false"),
  ),
  render: () =>
    renderWithoutScripts(
      serverBlocks.inertWords ?? "",
      "The words, before scripts run",
      { scripting: "waiting" },
    ),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(canvas.queryAllByRole("button")).toHaveLength(0);
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
  },
};

/**
 * While an exclusion applies, the name carries its words, "none of 1", and
 * the exclusion mark, and the excluded value shows the mark too.
 */
export const Excluded: Story = {
  parameters: showBlockCode(`renderFilterOptions({
  id: "status",
  label: "Status",
  condition: "exclusion",
  appliedLabel: "none of 1",
  scripted: true,
  options: [
    { value: "", label: "All", current: false, onSelect: clear },
    { value: "deployed", label: "deployed", current: false, onSelect: () => choose("deployed") },
    {
      value: "broken",
      label: "broken",
      current: false,
      excludedLabel: "broken, excluded",
      onSelect: () => choose("broken"),
    },
  ],
})`),
  render: () =>
    renderBlock(({ scripted }) =>
      renderFilterOptions({
        id: "status",
        label: "Status",
        condition: "exclusion",
        appliedLabel: "none of 1",
        scripted,
        options: [
          {
            value: "",
            label: "All",
            current: false,
            onSelect: () => undefined,
          },
          ...STATUSES.map(({ value }) => ({
            value,
            label: value,
            current: false,
            excludedLabel:
              value === "broken" ? `${value}, excluded` : undefined,
            onSelect: () => undefined,
          })),
        ],
      }),
    ),
  play: async ({ canvasElement }) => {
    await expect(
      queryDeep(canvasElement).getByRole("group", {
        name: "Status, none of 1",
      }),
    ).toBeInTheDocument();
  },
};

/** Right to left, the names stand on the right and the words wrap leftward. */
export const RightToLeft: Story = {
  name: "Right to left",
  parameters: showBlockCode(`html\`<div dir="rtl">
  \${renderFilterOptionsGrid([
    ${spellStatusWords("deployed").replaceAll("\n", "\n    ")},
    ${TAG_WORDS.replaceAll("\n", "\n    ")},
  ])}
</div>\``),
  decorators: [withRightToLeft],
  render: () =>
    renderBlock((context) =>
      renderFilterOptionsGrid([
        renderStatusWords(context, "deployed"),
        renderTagWords(context),
      ]),
    ),
};
