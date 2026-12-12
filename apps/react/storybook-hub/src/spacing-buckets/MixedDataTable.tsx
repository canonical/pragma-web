import { DataTable, type DataTableColumn } from "@canonical/dataviews-react";
import { Badge, Button, Chip } from "@canonical/react-ds-global";
import createMachineSource from "../../../../../packages/react/dataviews/src/storybook/machines/createMachineSource.js";
import { storyMachines } from "../../../../../packages/react/dataviews/src/storybook/machines/fixtures.js";
import useMachineProvider from "../../../../../packages/react/dataviews/src/storybook/machines/hooks/useMachineProvider.js";
import { Peer, Row } from "./measure.js";

// Match the default DataTable inset. Align the first label to the body grid
// once, then close the final row with the rest of that grid step.
export const rowPadding = "0.25rem";
export const startPhase = `mod(calc(var(--ds-control-group-baseline-nudge) - ${rowPadding}), var(--ds-spacing-baseline))`;
export const endPhase = `mod(calc(-1 * ${startPhase}), var(--ds-spacing-baseline))`;

const machineRows = storyMachines.slice(0, 5);
const mixedRows = machineRows.map((machine) => ({
  ...machine,
  name:
    machine.id === "m-02"
      ? "Western edge node"
      : machine.name.replace(".example.com", ""),
}));

const machineColumns = [
  {
    id: "name",
    header: "Machine",
    sizing: { kind: "flex", weight: 7, minPx: 140 },
  },
  {
    id: "status",
    header: "Status",
    sizing: { kind: "flex", weight: 4, minPx: 80 },
  },
] satisfies DataTableColumn[];

const createColumns = (badgeInChip: boolean): DataTableColumn[] => [
  {
    id: "name",
    header: "Host",
    sizing: { kind: "flex", weight: 1, minPx: 104 },
    cell: ({ value }) => (
      <span style={{ whiteSpace: "normal" }}>{String(value)}</span>
    ),
  },
  {
    id: "status",
    header: "Count",
    sizing: { kind: "fixed", px: 118 },
    cell: ({ value, rowId }) => {
      if (badgeInChip && rowId === "m-01") {
        return <Chip value="VM" badge={<Badge value={1} />} />;
      }
      return value === "running" ? <Badge value={1} /> : <Chip value="1" />;
    },
  },
  {
    id: "action",
    header: "Edit",
    sizing: { kind: "fixed", px: 108 },
    cell: () => <Button importance="secondary">Edit</Button>,
  },
];

const standardColumns = createColumns(false);
const nestedBadgeColumns = createColumns(true);
const indicatorGuide =
  "Alder has a Badge inside its Chip. Cedar shows a Badge. Dogwood shows a Chip.";

export function MachineTablePeer({
  kind,
}: {
  readonly kind: "repeating" | "mixed" | "badge";
}) {
  const repeating = kind === "repeating";
  const rows = repeating ? machineRows : mixedRows;
  const provider = useMachineProvider({
    source: () => createMachineSource({ rows }),
  });
  const columns = {
    repeating: machineColumns,
    mixed: standardColumns,
    badge: nestedBadgeColumns,
  }[kind];
  const inlineSize = repeating
    ? "22rem"
    : "min(28rem, calc(100vw - 2 * var(--ds-spacing-inset-surface-standard-inline)))";
  return (
    <Peer
      name={repeating ? "DataTable" : "DataTable with counts and dense buttons"}
      target=".data-table-body-cell, .data-table-header-cell .label"
      measure={repeating ? "lines" : undefined}
    >
      <div
        className="ds spacing-control-group"
        data-repeating-table={repeating ? "" : undefined}
        style={{
          fontSize: "var(--ds-typography-body-font-size)",
          paddingBlockStart: startPhase,
          paddingBlockEnd: endPhase,
        }}
      >
        <DataTable
          label={repeating ? "Machines" : "Machines with counts and actions"}
          provider={provider}
          columns={columns}
          style={{ inlineSize }}
        />
      </div>
    </Peer>
  );
}

export function MixedDataTable({ badgeInChip }: { badgeInChip?: boolean }) {
  return (
    <>
      <h3 className="h5">Mixed DataTable rows</h3>
      <Row useBodyBaseline style={{ flexWrap: "wrap", inlineSize: "100%" }}>
        <MachineTablePeer kind={badgeInChip ? "badge" : "mixed"} />
        <Peer name="Standalone button" target="button">
          <Button importance="secondary">Edit</Button>
        </Peer>
      </Row>
      {badgeInChip && <p>{indicatorGuide}</p>}
      <p>
        When the host name wraps, counts and actions share its first baseline.
      </p>
    </>
  );
}
