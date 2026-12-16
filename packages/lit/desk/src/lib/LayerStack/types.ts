/** A plate and its explanation. Relations connect this layer to the next one. */
export interface ModelLayer {
  id: string;
  label: string;
  subtitle?: string;
  tag?: string;
  meta?: string;
  description: string;
  /** Read from this layer down to its successor. */
  down?: string;
  /** Read from the successor back up to this layer. */
  up?: string;
  /** Optional CSS colour for the plate. */
  color?: string;
}
export interface LayerStackProps {
  label?: string;
  layers?: readonly ModelLayer[];
  selected?: string;
}
