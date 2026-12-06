import { render, screen } from "@testing-library/react";
import { type ComponentType, Suspense } from "react";
import { useLazyLoadQuery } from "react-relay";
import { describe, expect, it } from "vitest";
import {
  accentedNote,
  button,
  createTestEnvironment,
  GraphSite,
  LinkedText,
  link,
  type MentionsTestQuery,
  mentionsTestQuery,
} from "../../testing/graph/index.js";
import type { TextProps } from "../Prism/index.js";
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

async function renderText(
  text: string,
  options: {
    readonly variables?: typeof mentioned;
    readonly Text?: ComponentType<TextProps>;
  } = {},
) {
  const variables = options.variables ?? mentioned;
  // An explicit `Text: undefined` means no site component at all.
  const Text = "Text" in options ? options.Text : LinkedText;
  const environment = createTestEnvironment();

  await warmQuery(environment, mentionsTestQuery, variables);

  return render(
    <GraphSite environment={environment} Text={Text}>
      <Suspense>
        <MentioningText text={text} variables={variables} />
      </Suspense>
    </GraphSite>,
  );
}

describe("Prose", () => {
  it("draws plain paragraphs without a site's text component, reading no markup", async () => {
    await renderText(
      "Use a [link](ds:Link) and *not* <b>this</b>.\n\nThen go on.",
      {
        Text: undefined,
      },
    );

    expect(
      screen
        .getAllByRole("paragraph")
        .map((paragraph) => paragraph.textContent),
    ).toEqual(["Use a [link](ds:Link) and *not* <b>this</b>.", "Then go on."]);
    expect(screen.queryByRole("link")).toBeNull();
    expect(document.querySelector("b")).toBeNull();
  });

  it("hands the site's text component the text, untouched, and the things it mentions", async () => {
    const received: TextProps[] = [];
    const Spy = (props: TextProps) => {
      received.push(props);
      return null;
    };

    await renderText("See [it](ds:Link).", { Text: Spy });

    expect(received.at(-1)?.text).toBe("See [it](ds:Link).");
    expect(
      received.at(-1)?.mentions.map(({ uri, curie }) => [uri, curie]),
    ).toEqual([
      [link.uri, "ds:Link"],
      [button.uri, "ds:Button"],
    ]);
  });

  it("lets the site's component draw a mentioned thing as its chip, with its own label", async () => {
    await renderText(
      "Use a [link](ds:Link) or a [main action](https://ds.canonical.com/Button), not [these](ds:Tokens).",
    );

    const chips = screen.getAllByRole("link");
    expect(chips.map((chip) => chip.textContent)).toEqual(["Link", "Button"]);
    expect(chips[0]?.getAttribute("href")).toBe(
      `/components/${encodeURIComponent(link.uri)}`,
    );
    expect(screen.getByRole("paragraph").textContent).toBe(
      "Use a Link or a Button, not these.",
    );
  });

  it("finds a mention whose IRI arrives percent-encoded", async () => {
    await renderText(`See [it](${encodeURI(accentedNote.uri)}).`, {
      variables: { first: link.uri, second: accentedNote.uri },
    });

    expect(screen.getByRole("paragraph").textContent).toBe("See Libellé.");
  });
});
