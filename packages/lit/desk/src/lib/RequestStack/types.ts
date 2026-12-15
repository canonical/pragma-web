/** A single message, local action or note in reading order. */
export interface RequestStep {
  /** A layer name. Omit only on a note that applies to all lanes. */
  from?: string;
  /** A step without a destination stays on its own layer. */
  to?: string;
  label: string;
  kind?: "call" | "response" | "own" | "note";
  /** Further context to read below the message. */
  note?: string;
}

export type RequestView = "sequence" | "transcript";

export interface RequestStackProps {
  label?: string;
  /** A list in execution order. Omit to use an ordered list or preformatted text. */
  steps?: readonly RequestStep[];
  /** Override first-appearance order. Additional layers are appended as encountered. */
  layers?: readonly string[];
  view?: RequestView;
}
