import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import createQueryFollower from "./createQueryFollower.js";

describe("createQueryFollower", () => {
  /** A follower, with an edit open on the first clause. */
  const createFollower = (isCommanding = false) => {
    const parts = createQueryBarParts("name__contains=a");
    const { scope, editing, view, clause, readDraft } = parts;
    const follower = createQueryFollower(
      scope,
      editing,
      view,
      () => isCommanding,
    );
    clause.openPart(readDraft(), "value");
    return { ...parts, follower };
  };
  const conflict = [
    { field: "cores", operator: "gte", operands: [3] },
    { field: "cores", operator: "lte", operands: [1] },
  ] as const;

  it("ends the edit whose conjunct left, unless the bar moved it", () => {
    for (const isCommanding of [false, true]) {
      const { scope, editing, follower } = createFollower(isCommanding);
      scope.group.clear(["filter"]);
      follower.followQuery({ isMissed: false });
      expect(editing.readOpen() === null).toBe(!isCommanding);
    }
  });

  it("says a new contradiction once, and none that was missed", () => {
    for (const isMissed of [false, true]) {
      const { scope, said, follower } = createFollower();
      for (const predicate of conflict) scope.group.addPredicate(predicate);
      follower.followQuery({ isMissed });
      follower.followQuery({ isMissed: false });
      expect(said).toHaveLength(isMissed ? 0 : 1);
    }
  });

  it("ends the edit for every cause outside the bar", () => {
    for (const cause of ["adopt", "view", "revert", "reset"] as const) {
      const { scope, editing, view, clause, readDraft } =
        createQueryBarParts("name__contains=a");
      scope.group.setSearch("a");
      const last = scope.host.transitions.get();
      if (last === null) throw new Error("the search is a transition");
      let transition = last;
      const transitions = {
        ...scope.host.transitions,
        get: () => transition,
      };
      const host = { ...scope.host, transitions };
      const follower = createQueryFollower(
        { ...scope, host },
        editing,
        view,
        () => false,
      );
      clause.openPart(readDraft(), "value");
      transition = { ...last, cause };
      follower.followTransition();
      expect(editing.readOpen()).toBeNull();
    }
  });

  it("ends the edit for a move from outside, and only for a new one", () => {
    const { scope, editing, provider, follower } = createFollower();
    follower.followTransition();
    expect(editing.readOpen()).not.toBeNull();
    scope.group.setSearch("a");
    follower.followTransition();
    expect(editing.readOpen()).not.toBeNull();
    provider.store.reset();
    follower.followTransition();
    expect(editing.readOpen()).toBeNull();
  });
});
