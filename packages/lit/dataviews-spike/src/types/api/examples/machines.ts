import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";

export type Machine = {
  readonly id: string;
  readonly hostname: string;
  readonly status: "deployed" | "ready" | "broken";
  readonly cores: number;
};

export const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  fields: [
    { field: "hostname", kind: "text" },
    {
      field: "status",
      kind: "choices",
      options: ["deployed", "ready", "broken"],
    },
    { field: "cores", kind: "number" },
  ],
});

export const createMachinesProvider = (machines: readonly Machine[]) =>
  createDataViewsProvider({
    collection: machineCollection,
    source: createArraySource({
      rows: machines,
      collection: machineCollection,
      searchFields: ["hostname"],
    }),
  });
