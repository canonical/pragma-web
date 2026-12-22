import { describe, expect, it, vi } from "vitest";
import kitFormUtils, { createFieldProxy } from "./kitFormUtils.js";
import type { Kit3FieldContext, KitFormUtils } from "./types.js";

describe("kitFormUtils", () => {
  it("loads the functions of SvelteKit's form module", () => {
    expect(kitFormUtils.create_field_proxy).toBeTypeOf("function");
    expect(kitFormUtils.deep_set).toBeTypeOf("function");
    expect(kitFormUtils.flatten_issues).toBeTypeOf("function");
    expect(kitFormUtils.normalize_issue).toBeTypeOf("function");
  });

  it("calls SvelteKit 2's 4-argument create_field_proxy signature", () => {
    const captured: unknown[] = [];
    const stub: KitFormUtils = {
      ...kitFormUtils,
      create_field_proxy(target, getInput, setInput, getIssues) {
        captured.push(target, getInput, setInput, getIssues);
        return { kind: "kit2" };
      },
    };
    const getInput = () => ({ name: "Ada" });
    const setInput = vi.fn();
    const getIssues = () => ({});
    expect(createFieldProxy(stub, { getInput, setInput, getIssues })).toEqual({
      kind: "kit2",
    });
    expect(captured).toEqual([{}, getInput, setInput, getIssues]);
  });

  it("calls SvelteKit 3's context-based create_field_proxy signature", () => {
    let capturedContext: Kit3FieldContext | undefined;
    let capturedTarget: object | undefined;
    const stub: KitFormUtils = {
      ...kitFormUtils,
      create_field_proxy(context: Kit3FieldContext, target: object = {}) {
        capturedContext = context;
        capturedTarget = target;
        return { kind: "kit3" };
      },
    };
    const getInput = () => ({ name: "Ada" });
    const setInput = vi.fn();
    const getIssues = () => ({});
    expect(
      createFieldProxy(stub, {
        getInput,
        setInput,
        getIssues,
        formId: "abc123",
      }),
    ).toEqual({ kind: "kit3" });
    expect(capturedTarget).toEqual({});
    expect(capturedContext?.form_id).toBe("abc123");
    expect(capturedContext?.get).toBe(getInput);
    expect(capturedContext?.set).toBe(setInput);
    expect(capturedContext?.get_issues).toBe(getIssues);
    expect(capturedContext?.get_touched()).toEqual({});
    expect(capturedContext?.get_dirty()).toEqual({});
  });
});
