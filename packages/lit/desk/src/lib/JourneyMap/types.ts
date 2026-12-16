export interface JourneyStep {
  /** The same job name connects steps across journeys. Jobs may repeat. */
  job: string;
  /** Link to a named screen, in this desk or elsewhere. */
  frame?: string;
  note?: string;
}

export type Journey = {
  id: string;
  /** A question or goal in the person's own words. */
  label: string;
  steps: readonly JourneyStep[];
  /** Display the order as a hypothesis until it has been confirmed. */
  proposed?: boolean;
} & (
  | { persona: string; personas?: never }
  | { personas: readonly string[]; persona?: never }
);

export type JourneyView = "graph" | "lines" | "grid";
export interface JourneyMapProps {
  label?: string;
  journeys?: readonly Journey[];
  /** The inventory of jobs, including any without a journey. */
  jobs?: readonly string[];
  view?: JourneyView;
  /** Name of a job to trace across journeys. */
  selected?: string;
}
