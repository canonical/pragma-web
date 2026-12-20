import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./ImplementationCard.js";
import type { ImplementationCard } from "./types.js";

interface Args {
  card: ImplementationCard;
  labels?: Record<string, string>;
}
const card: ImplementationCard = {
  unit: "build:B2",
  title: "Read a record",
  version: "1",
  goal: "A page shows one record read from a file on disk, with no server.",
  rationale:
    "Every later step of the build reads records. Reading one end to end proves the format before more is built on it.",
  inScope: [
    "A reader for one record file",
    "The message shown when a file cannot be read",
  ],
  outOfScope: ["Writing or editing records", "Reading several files at once"],
  acceptance: [
    "A valid file shows every field of its record.",
    "A file that breaks the format shows one message naming the first fault.",
    "The page works when opened from disk.",
  ],
  dependsOn: ["build:B1", "spec:S3"],
  governedBy: [
    "Records are read-only in this release",
    { label: "The record format", href: "#format" },
  ],
  estimate: "2 days",
  risks: ["A large file blocks the page while it is read."],
  approvedBy: "the owner",
};
const meta = {
  title: "_work_in_progress/Desk/ImplementationCard",
  component: "desk-implementation-card",
  parameters: { layout: "padded" },
  args: { card },
  render: ({ card, labels }) =>
    html`<desk-implementation-card .card=${card} .labels=${labels ?? {}} .hrefFor=${(unit: string) => "#" + unit} style="max-inline-size:56rem"></desk-implementation-card>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

/** An approved card: this version authorises the work in its scope. */
export const Approved: Story = {};

/** A card with decisions still needed. It is not approved, and the open questions sit above the scope. */
export const NeedsApproval: Story = {
  args: {
    card: {
      ...card,
      approvedBy: undefined,
      openQuestions: [
        "Which text encodings does the reader accept?",
        "Is a file of several records an error, or read as its first record?",
      ],
    },
  },
};

/** A card that supersedes an earlier version. Approval of the earlier version does not carry over. */
export const Supersedes: Story = {
  args: {
    card: {
      ...card,
      version: "2",
      supersedes: { label: "version 1", href: "#version-1" },
      approvedBy: undefined,
      inScope: [...(card.inScope ?? []), "Reading several files at once"],
      outOfScope: ["Writing or editing records"],
      estimate: "4 days",
    },
  },
};

/** The earlier version, kept for the record. It says what replaced it and authorises no work. */
export const Superseded: Story = {
  args: {
    card: { ...card, supersededBy: { label: "version 2", href: "#version-2" } },
  },
};

/**
 * A card with fields of its own, in its own order and under its own headings.
 * Any field the element does not know is shown under its key, or under the
 * heading the page gives it in `labels`.
 */
export const OwnFields: Story = {
  args: {
    labels: {
      rationale: "Why now",
      inScope: "Brings together",
      outOfScope: "Leaves out",
      acceptance: "Done when",
      estimate: "Size",
      dependsOn: "Waits for",
      graphNodes: "Tasks of the graph",
      openQuestions: "Open",
    },
    card: {
      unit: "K2",
      title: "The reader, for the page and then the command line",
      version: "1",
      kind: "pull request",
      goal: "A record file is read through one function, and every reader shows the same fields.",
      rationale:
        "The page and the command line each read records today, and they disagree on dates.",
      where: "A new package beside the page",
      inScope: [
        "One function that reads a record file",
        "The page and the command line calling it",
      ],
      outOfScope: ["Writing records", "Reading over the network"],
      acceptance: [
        "Both readers show the same fields for the same file.",
        "A file with one fault planted fails for that fault.",
      ],
      estimate: "Estimated 1,500 to 2,500 lines with tests. One pull request.",
      dependsOn: ["K1"],
      graphNodes: ["R", "B2", "T1"],
      openQuestions: ["The package's name"],
      risks: ["The date format was read from documentation, not tried."],
    },
  },
};

/** The least a card states: the unit, the version and the goal. */
export const Minimal: Story = {
  args: { card: { unit: "B9", version: "1", goal: "Publish the guide." } },
};

/** Before a card is set, or with no script, the element shows its own content. */
export const Authored: Story = {
  render: () =>
    html`<desk-implementation-card><article><h2>Read a record</h2><p>A page shows one record read from a file on disk.</p><p><strong>Needs approval.</strong></p></article></desk-implementation-card>`,
};
