import { Card as DsCard } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import { FactValue } from "../Fact/index.js";
import { Prose } from "../Prose/index.js";
import { ThingLink } from "../ThingLink/index.js";
import type { CardViewProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-card";

/**
 * The plain card, in the design system's card: the thing's label, linked to
 * its page when it has one, its category and location, then its
 * description, and its version, status and facts as a list of terms. A slot
 * the thing does not have takes no room. `children` follow the facts, for an
 * override that adds its own parts.
 */
export default function CardView({
  uri,
  slots,
  home,
  className,
  children,
  ...props
}: CardViewProps): ReactElement {
  const { label, category, location, description, version, status, facts } =
    slots;
  const hasTerms = Boolean(version || status || facts.length > 0);

  return (
    <DsCard
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <DsCard.Header>
        <p className={`${componentCssClassName}-label`} dir="auto">
          {home === undefined ? (
            label
          ) : (
            <ThingLink home={home} uri={uri}>
              {label}
            </ThingLink>
          )}
        </p>
        <p className={`${componentCssClassName}-kind`}>
          <span className={`${componentCssClassName}-category`}>
            {category}
          </span>
          {location ? (
            <>
              {" "}
              <span className={`${componentCssClassName}-location`}>
                <FactValue fact={location} />
              </span>
            </>
          ) : null}
        </p>
      </DsCard.Header>
      {description || hasTerms || children ? (
        <DsCard.Content>
          {description ? <Prose>{description}</Prose> : null}
          {hasTerms ? (
            <dl className={`${componentCssClassName}-terms`}>
              {version ? (
                <div>
                  <dt>Version</dt>
                  <dd>
                    <FactValue fact={version} />
                  </dd>
                </div>
              ) : null}
              {status ? (
                <div>
                  <dt>Status</dt>
                  <dd>
                    <FactValue fact={status} />
                  </dd>
                </div>
              ) : null}
              {facts.map((fact, index) => (
                // A class names each property once, but nothing forbids a
                // provider from repeating a name; the position keeps keys
                // unique.
                // biome-ignore lint/suspicious/noArrayIndexKey: facts have no identity beyond their place in the list
                <div key={`${index}-${fact.name}`}>
                  <dt>{fact.name}</dt>
                  <dd>
                    <FactValue fact={fact} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {children}
        </DsCard.Content>
      ) : null}
    </DsCard>
  );
}
