/** One box of the drawing: a node of the anatomy, or the alternatives of a switch. */
export interface AnatomyPart {
  label: string;
  /** "node" for an anonymous role, "component" for a URI, "switch" for alternatives. */
  kind: "node" | "component" | "switch";
  cardinality?: string;
  slot?: string;
  /** Authored style keys. A value is a token, a literal, or a list read as a fallback chain. */
  styles: Record<string, unknown>;
  parts: AnatomyPart[];
}

export interface AnatomyStackProps {
  /** An anatomy document as YAML or JSON text. Leave empty to read the element's own text. */
  source: string;
  /** A parsed anatomy document, or its root node. Wins over the text. */
  anatomy?: object;
  /** "2d" draws a flat sheet seen from the front. "3d" separates the layers and lets the pointer orbit them. */
  view: "2d" | "3d";
  /** How far apart the layers are in 3D, from 0 to 1. */
  explode: number;
  /** Let the page scroll position separate the layers. The attribute is `scroll`. */
  byScroll: boolean;
}
