import { Button } from "@canonical/react-ds-global";
import type { ComponentProps } from "react";
import type { ComponentEntityQuery$data } from "#relay/__generated__/ComponentEntityQuery.graphql.js";

type Component = NonNullable<ComponentEntityQuery$data["component"]>;
type Family = Component["modifierFamilies"]["edges"][number]["node"];
type ButtonProps = ComponentProps<typeof Button>;

function variantProps(
  family: string,
  modifier: string,
): ButtonProps | undefined {
  if (
    family === "importance" &&
    (modifier === "primary" ||
      modifier === "secondary" ||
      modifier === "tertiary")
  ) {
    return { importance: modifier };
  }
  if (
    family === "anticipation" &&
    (modifier === "caution" ||
      modifier === "constructive" ||
      modifier === "destructive")
  ) {
    return { anticipation: modifier };
  }
  return undefined;
}

export function buttonFamilies(component: Component) {
  return component.modifierFamilies.edges
    .map(({ node }) => ({
      family: node,
      variants: node.modifiers.edges.flatMap(({ node: modifier }) => {
        const props = variantProps(
          node._meta.curie.split(".").at(-1) ?? "",
          modifier._meta.curie.split(".").at(-1) ?? "",
        );
        return props ? [{ modifier, props }] : [];
      }),
    }))
    .filter(({ variants }) => variants.length > 0);
}

// Composition only: the specimens are the native Button, not a wrapper API.
export function ButtonExample() {
  return (
    <section className="reference-section" aria-labelledby="example">
      <h2 id="example">Example</h2>
      <div className="reference-reading reference-specimen">
        <Button>Button</Button>
      </div>
    </section>
  );
}

export function ButtonVariants({
  families,
}: {
  families: {
    family: Family;
    variants: {
      modifier: Family["modifiers"]["edges"][number]["node"];
      props: ButtonProps;
    }[];
  }[];
}) {
  return (
    <section className="reference-variants" aria-labelledby="variants">
      <header className="reference-section">
        <h2 id="variants">Variants</h2>
      </header>
      {families.map(({ family, variants }) => (
        <section
          className="reference-variant-family"
          key={family.uri}
          aria-labelledby={`family-${family._meta.curie}`}
        >
          <h3 id={`family-${family._meta.curie}`}>
            {family.name ?? family._meta.curie}
          </h3>
          <ul className="reference-variant-examples">
            {variants.map(({ modifier, props }) => (
              <li key={modifier.uri}>
                <h4>{modifier.name ?? modifier._meta.curie}</h4>
                <Button {...props}>Button</Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
