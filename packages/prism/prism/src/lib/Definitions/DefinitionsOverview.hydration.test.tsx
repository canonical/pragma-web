import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanUpLenses, serveThenHydrateLens } from "../../testing/lensSite.js";

class DOMMatrixReadOnlyStub {
  readonly m22 = 1;
}

beforeAll(() => {
  (globalThis as { DOMMatrixReadOnly?: unknown }).DOMMatrixReadOnly ??=
    DOMMatrixReadOnlyStub;
});

afterEach(cleanUpLenses);

describe("the overview of the Definitions lens", () => {
  it("serves a pointer to the tree, hydrates it with no error, then draws every class", async () => {
    const { html, onRecoverableError, browserFetches } =
      await serveThenHydrateLens("/definitions/overview");

    expect(html).toContain("The overview is drawn in the browser.");
    expect(html).not.toContain("react-flow");
    await waitFor(() =>
      expect(
        document.querySelector(
          '[data-id="https://ds.canonical.com/Component"]',
        ),
      ).toBeTruthy(),
    );
    expect(
      onRecoverableError.mock.calls.map(([error]) => String(error)),
    ).toEqual([]);
    expect(browserFetches).not.toHaveBeenCalled();
  });

  it("opens a class's page when the reader chooses it", async () => {
    const { router } = await serveThenHydrateLens("/definitions/overview");
    const node = await waitFor(() => {
      const found = document.querySelector(
        '[data-id="https://ds.canonical.com/Tier"]',
      );
      if (!found) throw new Error("not drawn yet");
      return found;
    });

    await act(async () => {
      fireEvent.click(node);
    });

    await waitFor(() =>
      expect(router.getState().location.pathname).toBe(
        "/definitions/ds%3ATier",
      ),
    );
    expect(
      screen.queryByText("The overview is drawn in the browser."),
    ).toBeNull();
  });
});
