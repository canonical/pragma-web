import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { expect, waitFor } from "storybook/test";
import readHostName from "../../../storybook/machines/readHostName.js";
import useMachineProvider from "../../../storybook/machines/useMachineProvider.js";
import { DataTable, type DataTableColumn } from "./index.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-mark": "6px",
};

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("div");
  probe.style.cssText = `display:block;position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const columns: readonly DataTableColumn[] = [
  { id: "name", header: "Host", sortable: true },
  { id: "status", header: "Status", sortable: true },
  { id: "region", header: "Region" },
];

function Table({ label }: { readonly label: string }): ReactElement {
  const provider = useMachineProvider({
    prepare: (built) => {
      built.setSort([{ field: "status", direction: "asc" }]);
    },
  });
  return (
    <DataTable
      provider={provider}
      columns={columns}
      label={label}
      getRowLabel={readHostName}
    />
  );
}

const assertTier = async (section: HTMLElement) => {
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const mark = resolve(section, "var(--ds-spacing-mark)");
  await expect(itemInline).toBeGreaterThan(0);
  await expect(mark).toBeGreaterThan(0);

  // A header cell's parts are items of one row.
  const headers = [
    ...section.querySelectorAll<HTMLElement>(".ds.data-table-header-cell"),
  ];
  await expect(headers).toHaveLength(columns.length);
  for (const header of headers)
    await expect(
      Number.parseFloat(getComputedStyle(header).columnGap),
    ).toBeCloseTo(itemInline, 1);

  // A sorted heading's label and its direction mark are one mark gap apart.
  const sorts = [...section.querySelectorAll<HTMLElement>(".sort")];
  await expect(sorts.length).toBeGreaterThan(0);
  for (const sort of sorts)
    await expect(
      Number.parseFloat(getComputedStyle(sort).columnGap),
    ).toBeCloseTo(mark, 1);
  const sorted = section.querySelector<HTMLElement>(
    "[aria-sort] > .sort, [aria-sort] .sort",
  );
  const label = sorted?.querySelector<HTMLElement>(".label");
  const icon = sorted?.querySelector<HTMLElement>(":scope > :not(.label)");
  if (!label || !icon) throw new Error("Missing the sorted heading's parts");
  await expect(
    icon.getBoundingClientRect().left - label.getBoundingClientRect().right,
  ).toBeCloseTo(mark, 1);
};

const meta = {
  title: "_work_in_progress/DataViews/DataTable/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A header cell's parts sit one inline item gap apart, and a sortable
 * heading's label sits one mark gap from its direction mark. Each check then
 * repeats with distinct role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-table-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <Table label={`${tierLabels[tier]} machines`} />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-table-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll("[aria-sort] .sort > :not(.label)")
          .length,
      ).toBe(tiers.length),
    );
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};
