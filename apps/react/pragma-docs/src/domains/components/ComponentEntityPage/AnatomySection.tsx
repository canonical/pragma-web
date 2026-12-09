import type React from "react";
import RelatedLinks from "./RelatedLinks.js";
import type { RelatedNode } from "./relatedNodes.js";

interface AnatomySectionProps {
  /** The anatomy DSL (or the legacy classic text), when the graph has one. */
  readonly anatomy: string | null | undefined;
  /** Graph `subcomponents`: the component's parts. */
  readonly parts: readonly RelatedNode[];
  /** Graph `specializedBies`: the family members built on this component. */
  readonly specializedBy: readonly RelatedNode[];
}

const LinkRow = ({
  id,
  label,
  nodes,
}: {
  readonly id: string;
  readonly label: string;
  readonly nodes: readonly RelatedNode[];
}): React.ReactElement | null =>
  nodes.length === 0 ? null : (
    <section className="reference-prose-row" aria-labelledby={id}>
      <h3 id={id}>{label}</h3>
      <div className="reference-prose-content">
        <div className="reference-reading">
          <RelatedLinks nodes={nodes} />
        </div>
      </div>
    </section>
  );

/**
 * The Anatomy section: the anatomy DSL in the reading lane, then the
 * component's parts and family members as label-and-reading rows, the
 * construction `ComponentProse` uses. Parts and family members link to
 * their own detail pages because the catalog hides them (spec 027 FR-013).
 */
const AnatomySection = ({
  anatomy,
  parts,
  specializedBy,
}: AnatomySectionProps): React.ReactElement => (
  <section
    className="reference-prose"
    aria-labelledby="anatomy"
    data-layout="default"
  >
    <header className="reference-section">
      <h2 id="anatomy">Anatomy</h2>
      {anatomy && (
        <div className="reference-reading">
          <pre>
            <code>{anatomy}</code>
          </pre>
        </div>
      )}
    </header>
    <LinkRow id="anatomy-parts" label="Parts" nodes={parts} />
    <LinkRow
      id="anatomy-specialized-by"
      label="Specialized by"
      nodes={specializedBy}
    />
  </section>
);

export default AnatomySection;
