// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import attachMarkup from "./attachMarkup.js";
import submitByEnter from "./submitByEnter.js";

/** The names of what submitted a form holding some markup; null for none. */
const listSubmitters = (markup: string): readonly unknown[] => {
  const form = attachMarkup(`<form>${markup}</form>`).querySelector("form");
  if (form === null) throw new Error("expected a form");
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    return event.submitter?.textContent ?? null;
  });
  form.addEventListener("submit", submit);
  submitByEnter(form);
  return submit.mock.results.map(({ value }) => value);
};

describe("submitByEnter", () => {
  it("goes by the first submit button, unless that one is disabled", () => {
    const go = '<button type="button">No</button><button>Go</button>';
    expect(listSubmitters(`<input><input>${go}`)).toEqual(["Go"]);
    expect(listSubmitters("<input><button disabled>Go</button>")).toEqual([]);
  });

  it("goes without a button only from a form's single field", () => {
    expect(listSubmitters('<input><input type="checkbox">')).toEqual([null]);
    expect(listSubmitters("<input><input>")).toEqual([]);
  });
});
