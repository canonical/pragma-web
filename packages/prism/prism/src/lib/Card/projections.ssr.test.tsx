import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  arabicNote,
  button,
  createTestEnvironment,
  GraphSite,
  Thing,
  thingTestQuery,
} from "../../testing/graph/index.js";
import { Chip } from "../Chip/index.js";
import { PageHeader } from "../PageHeader/index.js";
import { Row } from "../Row/index.js";
import { warmQuery } from "../warmQuery/index.js";
import Card from "./Card.js";

async function renderOnServer(id: string): Promise<string> {
  const environment = createTestEnvironment();

  await warmQuery(environment, thingTestQuery, { id });

  return renderToString(
    <GraphSite environment={environment}>
      <Thing id={id}>
        {(node) => (
          <>
            <PageHeader node={node} />
            <Chip node={node} />
            <Row node={node} />
            <Card node={node} />
          </>
        )}
      </Thing>
    </GraphSite>,
  );
}

describe("the projections on the server", () => {
  it("render from the warmed store, with their links", async () => {
    const html = await renderOnServer(button.uri);
    const href = `/components/${encodeURIComponent(button.uri)}`;

    expect(html).not.toContain("Loading");
    expect(html).toContain("<h1");
    expect(html.split(`href="${href}"`)).toHaveLength(4);
  });

  it("render text in a right-to-left language as it is", async () => {
    const html = await renderOnServer(arabicNote.uri);

    expect(html).toContain("زر الإرسال");
    expect(html).toContain("مكوّن");
  });
});
