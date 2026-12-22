/** A task's state is independent of its kind. Unknown states stay visible for review. */
export type TaskState =
  | "planned"
  | "doing"
  | "done"
  | "owner"
  | "apart"
  | "unknown";

export interface PlanTask {
  /** Stable identifier, unique within this plan. */
  id: string;
  label: string;
  /** IDs of prerequisites. */
  needs?: readonly string[];
  /** A key in the chart's kinds dictionary. */
  kind?: string;
  /** Enclosing band groups, outermost first. */
  groups?: readonly string[];
  band?: string;
  /** Target release or calendar period, e.g. "0.10" or "2027 Q1". */
  period?: string;
  state?: TaskState;
  description?: string;
  /** Observable outcomes displayed in the task inspector. */
  acceptanceCriteria?: readonly string[];
  /** Absolute HTTP(S) URL of the pull request for this task. */
  pullRequest?: string;
  /** A few words shown on the node itself, such as a linked graph's "2 of 4". */
  summary?: string;
  /** Optional link back to the full task. */
  href?: string;
  /** Positive remaining effort in a common unit. Every unfinished task defaults to one. */
  duration?: number;
}

export interface TaskKind {
  label: string;
  /** A short, decorative text mark. The label is always read aloud. */
  symbol: string;
  /** CSS color for the task border and kind label. */
  color?: string;
}

export type PlanView = "graph" | "steps" | "now" | "table";

export interface PlanChartProps {
  label?: string;
  /** ID of the source table or application/json script. */
  source?: string;
  /** Composed and linked graphs, already read. Takes precedence over a table, and gives way to explicit tasks. */
  manifest?: import("./graphs.js").PlanManifest;
  /** Explicit tasks take precedence over a table. Replace the array when editing it. */
  tasks?: readonly PlanTask[];
  /** Extend or replace individual default kinds, leaving the rest unchanged. */
  kinds?: Readonly<Record<string, TaskKind>>;
  /**
   * What the chart shows: `graph` draws the tasks and what they need, `steps`
   * lists them in the order they can be done, `now` sorts them by what can be
   * worked on, and `table` lists them in rows. Defaults to `graph`.
   */
  view?: PlanView;
  /** Hide completed tasks in all views, keeping them available in the inspector. */
  hideDone?: boolean;
  /** Expand the canvas without losing the selection. */
  hideInspector?: boolean;
  /** Group the columns of the graph and of the steps by period. */
  byPeriod?: boolean;
  /** Select a task without changing the URL. */
  selected?: string;
}
