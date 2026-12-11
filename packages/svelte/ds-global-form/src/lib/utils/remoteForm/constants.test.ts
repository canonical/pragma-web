import { describe, expect, it } from "vitest";
import {
  REMOTE_INPUT_TYPES,
  REMOTE_MULTIPLE_INPUT_TYPES,
} from "./constants.js";

describe("REMOTE_INPUT_TYPES", () => {
  it("posts each numeric kind as a number and each toggle as a checkbox", () => {
    expect(REMOTE_INPUT_TYPES.number).toBe("number");
    expect(REMOTE_INPUT_TYPES.rating).toBe("number");
    expect(REMOTE_INPUT_TYPES.checkbox).toBe("checkbox");
    expect(REMOTE_INPUT_TYPES.switch).toBe("checkbox");
  });

  it("leaves a custom field to name its own type", () => {
    expect(REMOTE_INPUT_TYPES.custom).toBeNull();
  });
});

describe("REMOTE_MULTIPLE_INPUT_TYPES", () => {
  it("gives each kind that holds several values a type that posts an array", () => {
    expect(REMOTE_MULTIPLE_INPUT_TYPES).toEqual({
      select: "select multiple",
      combobox: "select multiple",
      choices: "checkbox",
      "rich-choices": "checkbox",
      file: "file multiple",
    });
  });
});
