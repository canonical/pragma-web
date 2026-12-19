import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { api, build, buildWithApi, spec } from "./ladders.example.js";
import { composePlan, type PlanManifest } from "./ladders.js";
import "./PlanChart.js";

interface Args {
  manifest: PlanManifest;
  byPeriod: boolean;
  hideDone: boolean;
}
const meta = {
  title: "Visualisations/Plan chart/Ladders",
  component: "desk-plan-chart",
  args: { byPeriod: false, hideDone: false },
  render: ({ manifest, byPeriod, hideDone }) =>
    html`<div style="padding:clamp(12px,3vw,48px)"><desk-plan-chart id="ladders" label=${manifest.title ?? "Plan"} .manifest=${manifest} ?by-period=${byPeriod} ?hide-done=${hideDone}></desk-plan-chart></div>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

/** Two ladders embedded in the same graph. A need on a step of the other ladder is written `spec:S3`. */
export const Composed: Story = {
  args: {
    manifest: { title: "Specification and build", compose: [spec, build] },
  },
};

/** A linked ladder is referenced from a distance: one special node that is a doorway to a whole other graph. Double-click it, or open it from its inspector, to see that ladder in full, then go back. One step waits on the whole ladder (`api`), another on one step inside it (`api:A4`). */
export const Linked: Story = {
  args: {
    manifest: {
      title: "Build, waiting on the API",
      compose: [
        spec,
        buildWithApi(
          ["B3"],
          ["B6", "Store through the API", "api"],
          ["B7", "Ship against the frozen interface", "api:A4"],
        ),
      ],
      link: { api },
    },
  },
};

/** A linked ladder joined and left at several points. It is drawn like any other. One entry and one exit are recommended in the documentation only. */
export const SeveralPoints: Story = {
  args: {
    manifest: {
      title: "Build, joined to the API at several points",
      compose: [
        spec,
        buildWithApi(
          ["B2", "B3"],
          ["B6", "Read through the API", "api:A2"],
          ["B7", "Ship against the frozen interface", "api:A4"],
        ),
      ],
      link: { api },
    },
  },
};

/** A need that resolves nowhere is still an issue: no ladder named `docs` is composed or linked. */
export const UnresolvedNeed: Story = {
  args: {
    manifest: {
      title: "Build, with a need that names nothing",
      compose: [
        spec,
        buildWithApi(["B3"], ["B6", "Publish the guide", "docs:D2"]),
      ],
      link: { api },
    },
  },
};

/** Columns by period with finished steps hidden, on a composed graph. */
export const ByPeriodHideDone: Story = {
  args: {
    manifest: { title: "Specification and build", compose: [spec, build] },
    byPeriod: true,
    hideDone: true,
  },
};

const linked: PlanManifest = {
  compose: [
    spec,
    buildWithApi(["B3"], ["B6", "Ship against the frozen interface", "api:A4"]),
  ],
  link: { api },
};
/** The same plan as an ordinary table, which reads without scripts. A linked ladder is one row of kind `ladder`, and the chart reads the rows. */
export const TableOnly: Story = {
  render: () =>
    html`<div style="padding:clamp(12px,3vw,48px)">
      <desk-plan-chart for="ladder-rows" label="Build, from a table"></desk-plan-chart>
      <table id="ladder-rows">
        <thead><tr><th>Step</th><th>Needs</th><th>State</th></tr></thead>
        <tbody>${composePlan(linked).map(
          (task) =>
            html`<tr id=${task.id} data-needs=${(task.needs ?? []).join(" ")} data-kind=${task.kind ?? "code"} data-state=${task.state ?? "open"}>
              <td><strong>${task.label}</strong></td><td data-title="Needs">${(task.needs ?? []).join(", ")}</td><td>${task.description ?? task.state}</td>
            </tr>`,
        )}</tbody>
      </table>
    </div>`,
};
