import { type RenderResult, render } from "@testing-library/react";
import { warmQuery } from "../../lib/warmQuery/index.js";
import createTestEnvironment from "./createTestEnvironment.js";
import {
  GraphSite,
  type GraphSiteProps,
  Thing,
  type ThingProps,
} from "./GraphSite.js";
import { thingTestQuery } from "./ThingTestQuery.js";

/**
 * Fetch one thing, as a route's `warm` would, then render what `draw`
 * makes of it inside the test site, so the first render already has it.
 */
export default async function renderThing(
  id: string,
  draw: ThingProps["children"],
  options: Omit<GraphSiteProps, "children" | "environment"> = {},
): Promise<RenderResult> {
  const environment = createTestEnvironment();

  await warmQuery(environment, thingTestQuery, { id });

  return render(
    <GraphSite environment={environment} {...options}>
      <Thing id={id}>{draw}</Thing>
    </GraphSite>,
  );
}
