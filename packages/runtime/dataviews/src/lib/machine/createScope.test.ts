import { describe, expect, it } from "vitest";
import createMachineContext from "../../../testing/createMachineContext.js";
import { resolveMessages } from "../messages/index.js";
import createScope from "./createScope.js";

describe("createScope", () => {
  it("speaks with the words it was given last, through that announcer", () => {
    const { context, said } = createMachineContext();
    const scope = createScope(context);
    scope.sayClause("clauseAdded", "name is a");
    const sheet: string[] = [];
    scope.update({
      announcer: { announce: (text) => void sheet.push(text) },
      messages: resolveMessages({ clauseAdded: ({ clause }) => `+${clause}` }),
    });
    scope.sayClause("clauseAdded", "name is b");
    scope.update({});
    scope.sayClause("clauseAdded", "name is c");
    expect(said).toEqual(["Added name is a. 2 items."]);
    expect(sheet).toEqual(["+name is b", "+name is c"]);
  });

  it("reads the facets the query was answered with", () => {
    const { context } = createMachineContext();
    const scope = createScope(context);
    const { latest, answered } = scope.readFacets();
    expect(latest).not.toBeNull();
    expect(answered).toBe(latest);
  });
});
