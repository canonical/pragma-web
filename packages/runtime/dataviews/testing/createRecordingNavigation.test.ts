import { describe, expect, it } from "vitest";
import createRecordingNavigation from "./createRecordingNavigation.js";

describe("createRecordingNavigation", () => {
  it("records each navigation with its history mode", () => {
    const recording = createRecordingNavigation();
    recording.navigation.navigate(new URLSearchParams("q=a"), {
      history: "replace",
      keepsQuery: false,
    });
    recording.navigation.navigate(new URLSearchParams("q=b"), {
      history: "push",
      keepsQuery: false,
    });
    expect(recording.writes).toEqual([
      ["q=a", "replace"],
      ["q=b", "push"],
    ]);
    expect(recording.navigation.read().toString()).toBe("q=b");
  });

  it("records what a subscriber was told, and stops when it leaves", () => {
    const recording = createRecordingNavigation({ params: "q=a" });
    const heard: string[] = [];
    const leave = recording.navigation.subscribe(() =>
      heard.push(recording.navigation.read().toString()),
    );
    recording.move("q=b");
    leave();
    recording.move("q=c");
    expect(heard).toEqual(["q=b"]);
    expect(recording.notifications).toEqual(["q=b"]);
  });

  it("steps back and forward through its stack", () => {
    const recording = createRecordingNavigation({ params: "q=a" });
    recording.navigation.navigate(new URLSearchParams("q=b"), {
      history: "push",
      keepsQuery: false,
    });
    expect(recording.back()).toBe(true);
    expect(recording.navigation.read().toString()).toBe("q=a");
    expect(recording.forward()).toBe(true);
    expect(recording.navigation.read().toString()).toBe("q=b");
  });

  it("stands on the URL given and spells hrefs against its path, and none without one", () => {
    const { navigation } = createRecordingNavigation({
      href: "/machines?q=b#list",
    });
    expect(navigation.read().toString()).toBe("q=b");
    expect(navigation.spellHref?.(new URLSearchParams("q=a"))).toBe(
      "/machines?q=a",
    );
    expect(
      createRecordingNavigation({ params: "q=c", href: "/machines?q=b" })
        .navigation.read()
        .toString(),
    ).toBe("q=c");
    expect(
      Object.hasOwn(createRecordingNavigation().navigation, "spellHref"),
    ).toBe(false);
  });

  it("counts its reads and subscriptions", () => {
    const recording = createRecordingNavigation();
    expect(recording.countReads()).toBe(0);
    recording.navigation.read();
    recording.navigation.subscribe(() => {});
    expect(recording.countReads()).toBe(1);
    expect(recording.countSubscriptions()).toBe(1);
  });
});
