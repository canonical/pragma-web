/*
 * Past the size a file usually keeps: the stories of the filter button are the
 * twins of those React keeps in one file under the same title, in the same
 * order, so the two are read side by side, and they share this file's options
 * and the code shown for them.
 */
import type { ArgTypes, Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  type BlockContext,
  renderBlock,
} from "../../../../storybook/blocks/index.js";
import { withRightToLeft } from "../../../../storybook/decorators/index.js";
import {
  describeOption,
  findFramedPage,
  queryDeep,
  renderWithoutScripts,
  showBlockCode,
} from "../../../../storybook/index.js";
import renderButton from "../../../common/templates/renderButton.js";
import renderFlag from "../../../common/templates/renderFlag.js";
import serverBlocks from "./blocks.server.ts?server";
import renderFilterButton from "./renderFilterButton.js";
import type { Condition } from "./types.js";

/** What the block is: a function has no docs data of its own to read. */
const INTRODUCTION = `A filter button opens the controls of one filter and shows whether that filter applies, and how many values it holds. Unlike a dropdown button, its purpose is filtering, and it carries an applied state. Unlike a chip, it opens a filter's controls rather than standing for an applied value. It serves the few filters people use most beside a search or a query bar, such as status, tags or pool.

The panel is a native popover, so it opens before scripts run.

Private: \`ds-data-views-query-bar\` draws it from the template function \`renderFilterButton\`, and no entry of the package exports it. Its options below are what the bar gives it.`;

/** The button's options, with no control: one story states some as its args. */
const OPTIONS = {
  id: describeOption(
    "string",
    "The panel's id, its own in its shadow root; the button's is spelled from it.",
    { required: true },
  ),
  label: describeOption("string", "The filter's name.", { required: true }),
  condition: describeOption(
    '"inclusion" | "exclusion" | "match" | "range" | "presence"',
    "The condition of the applied clause. While the filter applies, the button shows its mark before the count.",
  ),
  applied: describeOption(
    "number",
    "How many values the filter applies; 0 means none.",
    { initial: "0" },
  ),
  appliedLabel: describeOption(
    "string",
    `The words for the count in the button's name, such as "2 applied" or "none of 2", from the host's messages. Needed while \`applied\` is above 0.`,
  ),
  content: describeOption(
    "unknown",
    "The panel's content, as a template draws it: a checkbox list, or any control.",
    { required: true },
  ),
  isOpen: describeOption(
    "boolean",
    "Whether the panel shows, as its host last heard from `onToggle`.",
    { initial: "false" },
  ),
  onToggle: describeOption(
    "(open: boolean) => void",
    "Called with whether the panel shows, however it opens or closes: Escape, a click outside or the button.",
  ),
  panelControl: describeOption(
    "string",
    "The id a host that moves focus knows the panel by, which the panel carries as `data-control`.",
  ),
  disabled: describeOption(
    "boolean",
    "The button's disabled face: the panel does not open.",
    { initial: "false" },
  ),
  scripted: describeOption(
    "boolean",
    "Whether scripts run the host: false where a server draws it, and in the drawing that takes over its page.",
    { required: true },
  ),
} satisfies Required<ArgTypes<Parameters<typeof renderFilterButton>[0]>>;

const meta = {
  title: "components/FilterButton",
  tags: ["experimental"],
  argTypes: OPTIONS,
  // The panel is a popover in the top layer, which escapes every container,
  // so each docs preview gets its own frame.
  parameters: {
    docs: {
      description: { component: INTRODUCTION },
      story: { inline: false, iframeHeight: "360px" },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** What the disabled button is drawn from, each with a control of its own. */
type DisabledArgs = Pick<
  Parameters<typeof renderFilterButton>[0],
  "label" | "disabled" | "applied" | "appliedLabel" | "condition"
>;

/** One value a list offers, with how many records hold it. */
type Counted = { readonly value: string; readonly count: number };

const STATUSES: readonly Counted[] = [
  { value: "deployed", count: 12 },
  { value: "ready", count: 4 },
  { value: "commissioning", count: 2 },
  { value: "broken", count: 1 },
];

const ROW =
  "display: flex; flex-wrap: wrap; gap: var(--dimension-200); align-items: start";
const OPTION =
  "display: flex; align-items: center; gap: var(--dimension-100); min-block-size: var(--dimension-300)";
const HIDDEN =
  "position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%)";

/** What a story's host keeps under one key: a list of values, or a text. */
const readList = (state: BlockContext["state"], key: string): string[] =>
  (state[key] as string[] | undefined) ?? [];

/**
 * A checkbox list whose counts are part of each checkbox's name, such as
 * "deployed, 12". Each choice applies as it is ticked.
 */
const renderOptions = (
  selected: readonly string[],
  onChange: (selected: string[]) => void,
  values: readonly Counted[] = STATUSES,
): TemplateResult =>
  html`<div style="display: grid">
    ${values.map(
      ({ value, count }) =>
        html`<label style=${OPTION}
          ><input
            type="checkbox"
            name="status"
            value=${value}
            .checked=${renderFlag(selected.includes(value))}
            @change=${(event: Event) =>
              onChange(
                (event.target as HTMLInputElement).checked
                  ? [...selected, value]
                  : selected.filter((item) => item !== value),
              )}
          />${value}<span style=${HIDDEN}>, </span
          ><span style="color: var(--color-text-muted)">${count}</span></label
        >`,
    )}
  </div>`;

/** A status filter whose host holds its choices and whether its panel shows. */
const renderStatusFilter = (
  { scripted, state, set }: BlockContext,
  {
    key = "status",
    condition,
    initial = [],
  }: {
    readonly key?: string;
    readonly condition?: Condition;
    readonly initial?: readonly string[];
  } = {},
): TemplateResult => {
  const selected = key in state ? readList(state, key) : [...initial];
  const applied = selected.length;
  return renderFilterButton({
    id: key,
    label: "Status",
    condition,
    applied,
    appliedLabel:
      condition === "exclusion" ? `none of ${applied}` : `${applied} applied`,
    isOpen: state[`${key}:open`] === true,
    scripted,
    onToggle: (open) => set({ [`${key}:open`]: open }),
    content: renderOptions(selected, (next) => set({ [key]: next })),
  });
};

/** The checkboxes in the panel, as the stories' code spells them. */
const CHECKBOXES = `const options = html\`\${statuses.map(
  ({ value, count }) =>
    html\`<label>
      <input
        type="checkbox"
        name="status"
        value=\${value}
        .checked=\${selected.includes(value)}
        @change=\${() => toggle(value)}
      />
      \${value} \${count}
    </label>\`,
)}\`;`;

/** The status filter over its checkboxes, as a story's code calls it. */
const spellStatusFilter = (
  state = `applied: selected.length,
  appliedLabel: \`\${selected.length} applied\`,`,
): string => `renderFilterButton({
  id: "status",
  label: "Status",
  ${state}
  isOpen,
  scripted: true,
  onToggle,
  content: options,
})`;

/** What a story of the status filter shows: its checkboxes, then the block. */
const showStatusFilter = (state?: string): ReturnType<typeof showBlockCode> =>
  showBlockCode(`// selected and isOpen are what the host keeps for it.
${CHECKBOXES}

${spellStatusFilter(state)}`);

/** Nothing applies: the tertiary face, with the chevron. */
export const Default: Story = {
  parameters: showStatusFilter(),
  render: () => renderBlock((context) => renderStatusFilter(context)),
};

/**
 * While the filter applies, a badge shows the count, and the button's name
 * carries the host's words: "Status, 2 applied".
 */
export const Applied: Story = {
  parameters: showStatusFilter(`applied: 2,
  appliedLabel: "2 applied",`),
  render: () =>
    renderBlock((context) =>
      renderStatusFilter(context, { initial: ["deployed", "ready"] }),
    ),
};

/**
 * The applied clause's condition mark comes before the count, such as `≠`
 * for an exclusion clause, whose words say "none of 2".
 */
export const Conditions: Story = {
  parameters:
    showStatusFilter(`// "inclusion", "exclusion", "match", "range" or "presence".
  condition: "exclusion",
  applied: 2,
  appliedLabel: "none of 2",`),
  render: () =>
    renderBlock(
      (context) =>
        html`<div style=${ROW}>
          ${(
            ["inclusion", "exclusion", "match", "range", "presence"] as const
          ).map((condition) =>
            renderStatusFilter(context, {
              key: condition,
              condition,
              initial: ["deployed", "ready"],
            }),
          )}
        </div>`,
    ),
};

/** The panel stays open while its checkboxes change. */
export const CheckboxList: Story = {
  name: "Checkbox list",
  parameters: showStatusFilter(),
  render: () => renderBlock((context) => renderStatusFilter(context)),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Status" });
    await userEvent.click(trigger);
    // The panel is found through the button, in the button's own tree.
    const panel = (trigger.getRootNode() as ShadowRoot).getElementById(
      trigger.getAttribute("aria-controls") ?? "",
    ) as HTMLElement;
    await userEvent.click(
      within(panel).getByRole("checkbox", {
        hidden: true,
        name: /^deployed\s?,\s?12$/,
      }),
    );
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "Status, 1 applied" }),
      ).toHaveAttribute("aria-expanded", "true"),
    );
  },
};

const POOLS: readonly Counted[] = Array.from({ length: 24 }, (_, index) => ({
  value: `pool-${index + 1}`,
  count: (index * 7) % 13,
}));

/** A long list, with a search field the host adds to narrow it. */
export const LongList: Story = {
  name: "Long list",
  parameters:
    showBlockCode(`// selected, search and isOpen are what the host keeps for it.
renderFilterButton({
  id: "pool",
  label: "Pool",
  applied: selected.length,
  appliedLabel: \`\${selected.length} applied\`,
  isOpen,
  scripted: true,
  onToggle,
  content: html\`<input
      type="search"
      aria-label="Search pools"
      .value=\${search}
      @input=\${onSearch}
    />
    \${pools
      .filter((pool) => pool.includes(search))
      .map(
        (pool) =>
          html\`<label><input type="checkbox" value=\${pool} /> \${pool}</label>\`,
      )}\`,
})`),
  render: () =>
    renderBlock(({ scripted, state, set }) => {
      const selected = readList(state, "pools");
      const search = (state.search as string | undefined) ?? "";
      return renderFilterButton({
        id: "pool",
        label: "Pool",
        applied: selected.length,
        appliedLabel: `${selected.length} applied`,
        isOpen: state.open === true,
        scripted,
        onToggle: (open) => set({ open }),
        content: html`<input
            type="search"
            aria-label="Search pools"
            .value=${search}
            @input=${(event: Event) =>
              set({ search: (event.target as HTMLInputElement).value })}
          />${renderOptions(
            selected,
            (pools) => set({ pools }),
            POOLS.filter(({ value }) => value.includes(search)),
          )}`,
      });
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Pool" }));
    const search = await canvas.findByRole("searchbox", {
      hidden: true,
      name: "Search pools",
    });
    await userEvent.type(search, "pool-2");
    await waitFor(() =>
      expect(
        canvas.queryByRole("checkbox", { hidden: true, name: /^pool-1\b/ }),
      ).toBeNull(),
    );
    expect(
      canvas.getByRole("checkbox", { hidden: true, name: /^pool-2\b/ }),
    ).toBeInTheDocument();
  },
};

/** Button's disabled face; the panel does not open. */
export const Disabled: StoryObj<DisabledArgs> = {
  args: {
    label: "Status",
    disabled: true,
    applied: 2,
    appliedLabel: "2 applied",
    condition: "exclusion",
  },
  argTypes: {
    label: { control: "text" },
    disabled: { control: "boolean" },
    applied: { control: "number" },
    appliedLabel: { control: "text" },
    condition: {
      control: "select",
      options: ["inclusion", "exclusion", "match", "range", "presence"],
    },
  },
  parameters: showBlockCode(`renderFilterButton({
  id: "status",
  label: "Status",
  disabled: true,
  condition: "exclusion",
  applied: 2,
  appliedLabel: "2 applied",
  scripted: true,
  content: "Options",
})`),
  render: (args) =>
    renderBlock(({ scripted }) =>
      renderFilterButton({
        ...args,
        id: "status",
        scripted,
        content: "Options",
      }),
    ),
  play: async ({ canvasElement }) => {
    const trigger = queryDeep(canvasElement).getByRole("button", {
      name: /Status/,
    });
    await expect(trigger).toBeDisabled();
    await userEvent.click(trigger, { pointerEventsCheck: 0 });
    await expect(trigger.nextElementSibling?.matches(":popover-open")).toBe(
      false,
    );
  },
};

/** Density comes from the scope. */
export const Density: Story = {
  parameters: {
    baseline: true,
    ...showBlockCode(`${CHECKBOXES}

html\`<div class="dense">
  \${${spellStatusFilter(`applied: 1,
  appliedLabel: "1 applied",`).replaceAll("\n", "\n  ")}}
</div>\``),
  },
  render: () =>
    renderBlock(
      (context) =>
        html`<div style=${ROW}>
          ${["comfortable", "dense"].map(
            (density) =>
              html`<div class=${density}>
                ${renderStatusFilter(context, {
                  key: density,
                  initial: ["ready"],
                })}
              </div>`,
          )}
        </div>`,
    ),
};

/** In right-to-left text the mark and the count follow the label. */
export const RightToLeft: Story = {
  name: "Right to left",
  parameters: showStatusFilter(`condition: "exclusion",
  applied: 2,
  appliedLabel: "none of 2",`),
  decorators: [withRightToLeft],
  render: () =>
    renderBlock((context) =>
      renderStatusFilter(context, {
        condition: "exclusion",
        initial: ["deployed", "ready"],
      }),
    ),
};

/**
 * The same markup before any script runs, for a host that can spell
 * addresses, as a server sends it: the button opens the native popover, and
 * the panel holds a GET form whose Apply submits. The button stands here
 * without a page to draw, so the form leads nowhere.
 */
export const WithoutScripts: Story = {
  name: "Without scripts",
  parameters: showBlockCode(`renderFilterButton({
  id: "status",
  label: "Status",
  applied: 1,
  appliedLabel: "1 applied",
  scripted: false,
  content: html\`<form method="get">
    <label><input type="checkbox" name="status" value="ready" checked /> ready</label>
    <button type="submit" class="ds button secondary">Apply</button>
  </form>\`,
})`),
  render: () =>
    renderWithoutScripts(
      serverBlocks.filterButton ?? "",
      "The filter button, before scripts run",
      { scripting: "waiting", minBlockSize: "300px" },
    ),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Status, 1 applied" });
    await expect(trigger).toHaveAttribute("popovertarget", "status");
    await expect(trigger).not.toHaveAttribute("aria-expanded");
  },
};

/**
 * The block's host hears the panel open and close, however it happens:
 * `onToggle`, an option of the template, is called with whether the panel
 * shows.
 */
export const OnToggle: Story = {
  name: "On toggle",
  parameters: showBlockCode(`html\`\${renderFilterButton({
    id: "status",
    label: "Status",
    isOpen,
    scripted: true,
    // Keep what the panel says, and draw again.
    onToggle,
    content: "Options",
  })}
  <output>\${isOpen ? "open" : "closed"}</output>\``),
  render: () =>
    renderBlock(
      ({ scripted, state, set }) =>
        html`<div style=${ROW}>
          ${renderFilterButton({
            id: "status",
            label: "Status",
            isOpen: state.open === true,
            scripted,
            onToggle: (open) => set({ open }),
            content: "Options",
          })}<output>${state.open === true ? "open" : "closed"}</output>
        </div>`,
    ),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Status" });
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("open"),
    );
    // A browser light-dismisses a popover only on a trusted Escape, so the
    // button closes it here.
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("closed"),
    );
  },
};

/**
 * A host drives the panel, which is a native popover of the host's own
 * tree: it finds the panel by the id it gave the block, and shows it.
 */
export const PanelRef: Story = {
  name: "Panel ref",
  parameters:
    showBlockCode(`// The panel is a native popover of the host's own tree, under the id given.
const showPanel = (event: Event) =>
  ((event.currentTarget as Element).getRootNode() as ShadowRoot)
    .getElementById("status")
    ?.showPopover();

html\`\${renderFilterButton({
    id: "status",
    label: "Status",
    isOpen,
    scripted: true,
    onToggle,
    content: "Options",
  })}
  <button type="button" class="ds button secondary" @click=\${showPanel}>
    Open the status filter
  </button>\``),
  render: () =>
    renderBlock(
      ({ scripted, state, set }) =>
        html`<div style=${ROW}>
          ${renderFilterButton({
            id: "status",
            label: "Status",
            isOpen: state.open === true,
            scripted,
            onToggle: (open) => set({ open }),
            content: "Options",
          })}${renderButton({
            importance: "secondary",
            label: "Open the status filter",
            onClick: (event) =>
              ((event.currentTarget as Element).getRootNode() as ShadowRoot)
                .getElementById("status")
                ?.showPopover(),
          })}
        </div>`,
    ),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Open the status filter" }),
    );
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Status" })).toHaveAttribute(
        "aria-expanded",
        "true",
      ),
    );
  },
};
