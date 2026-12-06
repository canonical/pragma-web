import type { ReactElement } from "react";
import { useFragment } from "react-relay";
import { prismPageHeaderFragment } from "../graphql/index.js";
import { useProjection } from "../projection/index.js";
import PageHeaderView from "./PageHeaderView.js";
import type { PageHeaderProps } from "./types.js";

/**
 * The header of a thing's page, for any kind of thing: it reads the thing's
 * slots and draws the site's header for the thing's nearest class, or the
 * plain `PageHeaderView`.
 */
export default function PageHeader({
  node,
  ...props
}: PageHeaderProps): ReactElement {
  const data = useFragment(prismPageHeaderFragment, node);
  const { uri, Override, home } = useProjection(data, "header");
  const View = Override ?? PageHeaderView;

  return <View {...props} home={home} slots={data._meta.slots} uri={uri} />;
}
