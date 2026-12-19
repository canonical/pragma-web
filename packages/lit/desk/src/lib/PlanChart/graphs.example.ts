import type { TaskGraph } from "./graphs.js";

// A specification, the build that follows it, and an API kept by another team.
export const spec: TaskGraph = {
  graph: "spec",
  title: "Specification",
  owner: "the writers",
  nodes: [
    {
      id: "S1",
      kind: "decision",
      label: "Agree the scope",
      state: "done",
      period: "0.1",
    },
    {
      id: "S2",
      kind: "design",
      label: "Draw the reading flow",
      needs: ["S1"],
      state: "done",
      period: "0.1",
    },
    {
      id: "S3",
      kind: "work",
      label: "Write the record format",
      needs: ["S1"],
      state: "doing",
      period: "0.2",
    },
    {
      id: "S4",
      kind: "decision",
      label: "Approve the specification",
      needs: ["S2", "S3"],
      state: "open",
      period: "0.2",
    },
  ],
};

export const build: TaskGraph = {
  graph: "build",
  title: "Build",
  owner: "the builders",
  nodes: [
    {
      id: "B1",
      kind: "infrastructure",
      label: "Set up the workspace",
      state: "done",
      period: "0.1",
    },
    {
      id: "B2",
      kind: "code",
      label: "Read a record",
      needs: ["B1", "spec:S3"],
      state: "open",
      period: "0.2",
    },
    {
      id: "B3",
      kind: "code",
      label: "Draw the reading flow",
      needs: ["B1", "spec:S2"],
      state: "doing",
      period: "0.2",
    },
    {
      id: "B4",
      kind: "code",
      label: "Join the two",
      needs: ["B2", "B3"],
      state: "open",
      period: "0.3",
    },
    {
      id: "B5",
      kind: "decision",
      label: "Release",
      needs: ["B4", "spec:S4"],
      state: "open",
      period: "0.3",
    },
  ],
};

export const api: TaskGraph = {
  graph: "api",
  title: "The API graph",
  owner: "the platform team",
  page: "#api",
  nodes: [
    { id: "A1", kind: "design", label: "Name the resources", state: "done" },
    {
      id: "A2",
      kind: "code",
      label: "Serve the records",
      needs: ["A1"],
      state: "done",
    },
    {
      id: "A3",
      kind: "code",
      label: "Accept writes",
      needs: ["A2"],
      state: "doing",
    },
    {
      id: "A4",
      kind: "decision",
      label: "Freeze the interface",
      needs: ["A3"],
      state: "open",
    },
  ],
};

/** The build, with nodes that hand over to the API graph and wait on it. */
export const buildWithApi = (
  entry: string[],
  ...waits: [id: string, label: string, need: string][]
): TaskGraph => ({
  ...build,
  nodes: [
    ...(build.nodes ?? []).filter((node) => node.id !== "B5"),
    {
      id: "api",
      kind: "graph",
      graph: "api",
      label: "The API graph",
      needs: entry,
    },
    ...waits.map(([id, label, need]) => ({
      id,
      kind: "code",
      label,
      needs: [need],
      state: "open",
    })),
  ],
});
