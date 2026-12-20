import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { api, build, buildWithApi, spec } from "./graphs.example.js";
import { composePlan, type PlanManifest } from "./graphs.js";
import "./PlanChart.js";

interface Args {
  manifest: PlanManifest;
  byPeriod: boolean;
  hideDone: boolean;
}
const meta = {
  title: "Visualisations/Plan chart/Task graphs",
  component: "desk-plan-chart",
  args: { byPeriod: false, hideDone: false },
  render: ({ manifest, byPeriod, hideDone }) =>
    html`<div style="padding:clamp(12px,3vw,48px)"><desk-plan-chart id="graphs" label=${manifest.title ?? "Plan"} .manifest=${manifest} ?by-period=${byPeriod} ?hide-done=${hideDone}></desk-plan-chart></div>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

/** Two task graphs embedded in the same chart. A need on a node of the other graph is written `spec:S3`. */
export const Composed: Story = {
  args: {
    manifest: { title: "Specification and build", compose: [spec, build] },
  },
};

/** Groups can span files. Fold either platform to focus on its sibling without hiding the shared specification. */
export const NestedBands: Story = {
  args: {
    byPeriod: true,
    manifest: {
      title: "Reader releases",
      compose: [
        spec,
        {
          graph: "reader",
          title: "Reader",
          bands: [
            {
              groups: ["Apps", "Desktop"],
              name: "Reader",
              nodes: [
                {
                  id: "D1",
                  label: "Read a record",
                  needs: ["spec:S3"],
                  period: "0.2",
                },
                {
                  id: "D2",
                  label: "Show the page",
                  needs: ["D1"],
                  period: "0.3",
                },
              ],
            },
            {
              groups: ["Apps", "Mobile"],
              name: "Reader",
              nodes: [
                {
                  id: "M1",
                  label: "Open the page",
                  needs: ["spec:S2"],
                  period: "0.3",
                },
              ],
            },
          ],
        },
        {
          graph: "export",
          title: "Export",
          bands: [
            {
              groups: ["Apps", "Desktop"],
              name: "Print",
              nodes: [
                {
                  id: "P",
                  label: "Print the page",
                  needs: ["reader:D2"],
                  period: "0.4",
                },
              ],
            },
          ],
        },
      ],
    },
  },
};

/** A linked graph is referenced from a distance: one special node that is a doorway to a whole other graph. Double-click it, or open it from its inspector, to see that graph in full, then go back. Press the plus on it to expand it in place, and the minus on its lane to collapse it. One node waits on the whole graph (`api`), another on one node inside it (`api:A4`). */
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

/** A linked graph joined and left at several points. It is drawn like any other. One entry and one exit are recommended in the documentation only. */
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

/** A need that resolves nowhere is still an issue: no graph named `docs` is composed or linked. */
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

/** Columns by period with finished nodes hidden, on two composed graphs. */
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
/** The same plan as an ordinary table, which reads without scripts. A linked graph is one row of kind `graph`, and the chart reads the rows. */
export const TableOnly: Story = {
  render: () =>
    html`<div style="padding:clamp(12px,3vw,48px)">
      <desk-plan-chart for="graph-rows" label="Build, from a table"></desk-plan-chart>
      <table id="graph-rows">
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
