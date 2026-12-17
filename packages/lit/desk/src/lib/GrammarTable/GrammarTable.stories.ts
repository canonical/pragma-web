import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { expect, userEvent, within } from "storybook/test";
import "./GrammarTable.js";
import type { GrammarTableProps } from "./types.js";

const meta = {
  title: "Desk/GrammarTable",
  component: "desk-grammar-table",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  render: ({
    entities,
    verbs,
    hideDetails = false,
  }) => html`<desk-grammar-table .entities=${entities} .verbs=${verbs} .hideDetails=${hideDetails}>
    <p>Open Saturday’s list, complete a task or undo the last change.</p>
  </desk-grammar-table>`,
} satisfies Meta<GrammarTableProps>;
export default meta;
type Story = StoryObj<GrammarTableProps>;

/** Trace the design of a shared task list from a user goal to a release. */
export const DeskAuthoring: Story = {
  args: {
    entities: [
      {
        name: "desk",
        glyph: "Title",
        home: "desk.js",
        vital: "Product name",
        note: "The product’s design record and the pages in its navigation.",
      },
      {
        name: "tab",
        glyph: "Navigation label",
        home: "desk.js",
        vital: "Destination",
        note: "An entry in the ordered list of pages.",
      },
      {
        name: "page",
        glyph: "Heading",
        home: "HTML file",
        vital: "Draft or settled",
        note: "A hand-written document with a stable URL.",
      },
      {
        name: "journey",
        glyph: "J1",
        home: "Journeys",
        vital: "Persona and goal",
        note: "An organiser needs to hand off a pickup.",
      },
      {
        name: "step",
        glyph: "Step number",
        home: "Journeys",
        vital: "Job",
        note: "A step can lead to the drawing that illustrates it.",
      },
      {
        name: "frame",
        glyph: "F1",
        home: "Frames",
        vital: "Screen state",
        note: "The task list with the bakery pickup selected.",
      },
      {
        name: "scene",
        glyph: "Play",
        home: "Motion",
        vital: "Duration",
        note: "A sequence of snapshots showing completion and Undo.",
      },
      {
        name: "round",
        glyph: "Round number",
        home: "Studio",
        vital: "Open questions",
        note: "Alternatives being considered together.",
      },
      {
        name: "question",
        glyph: "Question ID",
        home: "Studio",
        vital: "Decision status",
        note: "Should a completed task stay in place until the next visit?",
      },
      {
        name: "decision",
        glyph: "Decision ID",
        home: "Info",
        vital: "Source",
        note: "A recorded choice with a link to the original discussion.",
      },
      {
        name: "task",
        glyph: "T1",
        home: "Plan",
        vital: "Readiness",
        note: "Implement and test the Undo interaction.",
      },
      {
        name: "period",
        glyph: "0.2",
        home: "Plan",
        vital: "Target release",
        note: "Groups delivery work independently of its prerequisites.",
      },
    ],
    verbs: [
      {
        name: "open",
        force: "read",
        register: "navigate",
        on: [
          "desk",
          "tab",
          "page",
          "journey",
          "frame",
          "scene",
          "round",
          "task",
        ],
        note: "Follow the reference without changing the source.",
      },
      {
        name: "create",
        force: "write",
        register: "author",
        on: ["desk"],
        home: "pragma create desk",
        hint: "Use --with-components for a local copy of the interactive elements.",
        note: "Start with Info and the requested tabs.",
      },
      {
        name: "add",
        force: "write",
        register: "author",
        on: [
          "tab",
          "page",
          "journey",
          "step",
          "frame",
          "scene",
          "round",
          "question",
          "task",
        ],
        note: "Give the new item a stable reference before linking to it.",
      },
      {
        name: "rename",
        force: "write",
        register: "author",
        on: ["desk", "tab", "page", "journey", "task", "period"],
        note: "Change the displayed label and preserve existing links.",
      },
      {
        name: "reorder",
        force: "write",
        register: "arrange",
        on: ["tab", "step", "frame"],
        note: "Move the entry in the authored sequence without renumbering its references.",
      },
      {
        name: "link",
        force: "write",
        register: "connect",
        on: ["page", "step", "frame", "scene", "question", "decision", "task"],
        note: "Keep a direct route from the evidence to the work it informs.",
      },
      {
        name: "annotate",
        force: "write",
        register: "author",
        on: ["step", "frame", "scene", "task"],
        note: "Explain the detail the reviewer should check.",
      },
      {
        name: "compare",
        force: "read",
        register: "review",
        on: ["frame", "scene", "round"],
        home: "Gallery",
        hint: "Use pairs for two alternatives.",
        note: "Inspect the two states at the same scale.",
      },
      {
        name: "play",
        force: "read",
        register: "review",
        on: ["scene"],
        gesture: "Select Play in the motion controls",
        note: "Review the change at its authored speed.",
      },
      {
        name: "answer",
        force: "decide",
        register: "review",
        on: ["question"],
        note: "Record the owner’s answer and the reasoning behind it.",
      },
      {
        name: "record",
        force: "decide",
        register: "review",
        on: ["decision"],
        note: "Promote a settled answer to Info and retain its source.",
      },
      {
        name: "schedule",
        force: "plan",
        register: "arrange",
        on: ["task"],
        home: "Plan source",
        hint: "Set data-period on the row.",
        note: "Assign a target release without changing the dependency graph.",
      },
      {
        name: "inspect",
        force: "read",
        register: "review",
        on: ["task", "period"],
        note: "Check the work included and what still blocks it.",
      },
      {
        name: "archive",
        force: "write",
        register: "maintain",
        on: ["page", "round"],
        note: "Keep the original page and its inbound links available.",
      },
      {
        name: "clear selection",
        force: "read",
        register: "navigate",
        on: [],
        unbound: "Reset in the matrix toolbar",
        note: "Return to the first available binding and show every entity.",
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const matrix = canvasElement.querySelector("desk-grammar-table");
    if (!matrix) throw Error("Missing matrix");
    await matrix.updateComplete;
    const body = matrix.shadowRoot?.querySelector<HTMLElement>('[part="body"]');
    if (!body) throw Error("Missing matrix body");
    const controls = within(body);
    await userEvent.click(
      controls.getByRole("button", { name: "link · step" }),
    );
    await expect(
      controls.getByRole("heading", { name: "link · step" }),
    ).toBeVisible();
  },
};

/** Search for "task" or "Space" to explore a binding. */
export const TodoList: Story = {
  args: {
    entities: [
      {
        name: "list",
        glyph: "■",
        vital: "Open tasks",
        note: "Saturday errands, shared with the household.",
      },
      {
        name: "section",
        glyph: "≡",
        note: "A set of tasks for one part of the day.",
      },
      {
        name: "task",
        glyph: "Row number",
        home: "Saturday",
        note: "Collect the birthday cake at Rose Street Bakery.",
      },
      {
        name: "subtask",
        glyph: "□",
        note: "One check on the way to completing a task.",
      },
      { name: "note", glyph: "¶", note: "Show order 382 at the counter." },
      {
        name: "reminder",
        glyph: "◷",
        vital: "Next alert",
        note: "Notify the assignee before the pickup.",
      },
      {
        name: "person",
        glyph: "Initials",
        note: "Someone who shares the list.",
      },
    ],
    verbs: [
      {
        name: "open",
        on: ["list", "section", "task", "note", "person"],
        key: "Enter",
        force: "navigate",
        note: "Open the selection beside the list.",
      },
      {
        name: "add",
        on: ["section", "task", "subtask", "note", "reminder"],
        key: "N",
        force: "create",
        note: "Add an item to the current selection.",
      },
      {
        name: "rename",
        on: ["list", "section", "task", "subtask"],
        key: "F2",
        force: "edit",
      },
      {
        name: "complete",
        on: ["task", "subtask"],
        key: "Space",
        force: "edit",
        gesture: "Slide to the right",
        hint: "Undo appears in the same row.",
        note: "Move the task to Completed. Cancel any pending reminder.",
      },
      {
        name: "reopen",
        on: ["task", "subtask"],
        key: "Space",
        force: "edit",
        note: "Restore a completed task to its original position.",
      },
      {
        name: "move",
        on: ["section", "task", "subtask"],
        gesture: "Drag the row number",
        force: "organise",
      },
      {
        name: "assign",
        on: ["task"],
        key: "A",
        force: "organise",
        note: "Choose a person from the shared list.",
      },
      {
        name: "snooze",
        on: ["task", "reminder"],
        key: "S",
        force: "schedule",
        note: "Postpone the alert and keep the original deadline.",
      },
      { name: "share", on: ["list", "task"], force: "organise" },
      { name: "remove", on: ["note", "reminder", "person"], force: "edit" },
      {
        name: "undo",
        on: [],
        key: "Mod+Z",
        force: "edit",
        note: "Reverse the last change.",
      },
      { name: "back", on: [], key: "Escape", force: "navigate" },
    ],
  },
  play: async ({ canvasElement }) => {
    const element = canvasElement.querySelector("desk-grammar-table");
    if (!element) throw new Error("Missing grammar table");
    await element.updateComplete;
    const body =
      element.shadowRoot?.querySelector<HTMLElement>('[part="body"]');
    if (!body) throw new Error("Missing matrix");
    const controls = within(body);
    await userEvent.click(
      controls.getByRole("button", { name: "complete · task" }),
    );
    await expect(
      controls.getByRole("heading", { name: "complete · task" }),
    ).toBeVisible();
  },
};

/** Explore the objects handled by the Pragma CLI. */
export const PragmaCLI: Story = {
  args: {
    entities: [
      { name: "desk", note: "A folder of editable HTML pages." },
      { name: "package", note: "A reusable library, tool or stylesheet." },
      {
        name: "component",
        note: "An implementation of a design system component.",
      },
      { name: "token", note: "A named design decision." },
      { name: "block", note: "A building block in the design system." },
      {
        name: "skill",
        note: "Instructions for a design or implementation task.",
      },
    ],
    verbs: [
      {
        name: "create",
        on: ["desk", "package", "component"],
        force: "write",
        home: "pragma create",
        note: "Preview the generated files with --dry-run.",
      },
      {
        name: "list",
        on: ["token", "block", "skill"],
        force: "read",
        note: "List entries in the selected tier.",
      },
      {
        name: "lookup",
        on: ["token", "block", "skill"],
        force: "read",
        note: "Read the definition of a named entry.",
      },
    ],
  },
};

/** A theme editor groups verbs by register. The matrix also works without key bindings. */
export const Theming: Story = {
  args: {
    entities: [
      "theme",
      "area",
      "band",
      "collection",
      "group",
      "token",
      "cable",
      "choice",
      "variant",
      "check",
      "block",
    ].map((name) => ({ name })),
    verbs: [
      {
        name: "open",
        register: "moving",
        on: ["theme", "area", "collection", "group"],
        note: "Zoom in without changing the theme.",
      },
      {
        name: "step out",
        register: "moving",
        on: ["area", "collection", "group"],
      },
      { name: "follow", register: "moving", on: ["cable"] },
      {
        name: "find",
        register: "moving",
        on: ["theme", "collection", "group", "token", "check", "block"],
      },
      { name: "set", register: "acting", on: ["token", "choice"] },
      { name: "connect", register: "acting", on: ["token", "cable"] },
      {
        name: "remove",
        register: "acting",
        on: ["group", "token", "cable", "variant"],
      },
      { name: "repair", register: "acting", on: ["check"] },
    ],
  },
};
export const Fallback: Story = { args: { entities: [], verbs: [] } };
