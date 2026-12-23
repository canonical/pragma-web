import { describe, expect, it } from "vitest";
import createFilterScene from "../../../testing/createFilterScene.js";
import presentWords from "./presentWords.js";

describe("presentWords", () => {
  const status = {
    field: "status",
    kind: "choices",
    options: ["failed", "ready"],
  } as const;

  it("links each word to its edit, until scripts run", () => {
    const scene = createFilterScene(status, "status=failed");
    const { words, controls } = presentWords(scene);
    expect(words.words).toMatchObject([
      { label: "All", current: false },
      { label: "failed", current: true },
      { label: "ready", href: expect.stringContaining("status=ready") },
    ]);
    expect(controls.map(({ id }) => id)).toEqual(
      words.words.map(({ id }) => id),
    );
    // The current one changes nothing.
    expect(controls.at(1)?.act).toMatchObject({ command: null });
    const scripted = presentWords({ ...scene, isScripted: true });
    expect(scripted.words.words.at(2)?.href).toBeNull();
  });
});
