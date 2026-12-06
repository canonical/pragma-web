import { render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { useLazyLoadQuery } from "react-relay";
import { describe, expect, it } from "vitest";
import {
  accentedNote,
  button,
  createTestEnvironment,
  GraphSite,
  link,
  type MentionsTestQuery,
  mentionsTestQuery,
} from "../../testing/graph/index.js";
import { warmQuery } from "../warmQuery/index.js";
import Prose from "./Prose.js";

const mentioned = { first: link.uri, second: button.uri };

function MentioningText({
  text,
  variables,
}: {
  readonly text: string;
  readonly variables: typeof mentioned;
}) {
  const { first, second } = useLazyLoadQuery<MentionsTestQuery>(
    mentionsTestQuery,
    variables,
  );
  const mentions = [first, second].filter(
    (thing): thing is NonNullable<typeof thing> => thing != null,
  );

  return <Prose mentions={mentions}>{text}</Prose>;
}

async function renderText(text: string, variables = mentioned) {
  const environment = createTestEnvironment();

  await warmQuery(environment, mentionsTestQuery, variables);

  return render(
    <GraphSite environment={environment}>
      <Suspense>
        <MentioningText text={text} variables={variables} />
      </Suspense>
    </GraphSite>,
  );
}

describe("Prose", () => {
  it("draws a link to a mentioned thing as its chip, with the thing's own label", async () => {
    await renderText(
      "Use a [link](ds:Link) or a [main action](https://ds.canonical.com/Button).",
    );

    const chips = screen.getAllByRole("link");
    expect(chips.map((chip) => chip.textContent)).toEqual(["Link", "Button"]);
    expect(chips[0]?.getAttribute("href")).toBe(
      `/components/${encodeURIComponent(link.uri)}`,
    );
    expect(screen.getByRole("paragraph").textContent).toBe(
      "Use a Link or a Button.",
    );
  });

  it("leaves a bare compact name in a sentence as text", async () => {
    await renderText("Prefer ds:Link to a plain anchor.");

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("paragraph").textContent).toBe(
      "Prefer ds:Link to a plain anchor.",
    );
  });

  it("keeps the words of a link to a thing it was not given, without a link", async () => {
    await renderText("See [the tokens](ds:Tokens).");

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("paragraph").textContent).toBe("See the tokens.");
  });

  it("keeps an ordinary web link, and renders no raw HTML", async () => {
    await renderText(
      'Read [the guide](https://example.com/guide). <script>alert("x")</script>',
    );

    expect(
      screen.getByRole("link", { name: "the guide" }).getAttribute("href"),
    ).toBe("https://example.com/guide");
    expect(document.querySelector("script")).toBeNull();
  });

  it("finds a mentioned thing whose IRI Markdown percent-encodes", async () => {
    await renderText(`See [it](${accentedNote.uri}).`, {
      first: link.uri,
      second: accentedNote.uri,
    });

    expect(screen.getByRole("paragraph").textContent).toBe("See Libellé.");
  });

  it("drops a script or data address, keeping the words", async () => {
    await renderText(
      "[one](javascript:alert(1)) and [two](data:text/html,x) stay words.",
    );

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("paragraph").textContent).toBe(
      "one and two stay words.",
    );
  });

  it("renders plain Markdown with no mentions given", () => {
    render(
      <GraphSite>
        <Prose>{"Some *emphasis* and [a link](ds:Link)."}</Prose>
      </GraphSite>,
    );

    expect(screen.getByRole("paragraph").textContent).toBe(
      "Some emphasis and a link.",
    );
    expect(screen.getByText("emphasis").tagName).toBe("EM");
  });
});
