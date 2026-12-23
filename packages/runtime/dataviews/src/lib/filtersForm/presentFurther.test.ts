import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import presentFurther from "./presentFurther.js";

describe("presentFurther", () => {
  const cpu = { field: "cpu", kind: "number" } as const;

  it("has none while the address holds one conjunct", () => {
    const scene = createFiltersScene(cpu, "cpu__gte=4");
    expect(presentFurther(scene, "gte")).toEqual({ further: [], acts: [] });
  });

  it("reads each as its control reads, submits it under its place, and leads its Clear to the rest", () => {
    const tags = {
      field: "tags",
      kind: "choices",
      options: ["gpu", "nvme"],
      multiple: true,
    } as const;
    const scene = createFiltersScene(tags, "tags=gpu&tags__isAny__1=nvme");
    const { further, acts } = presentFurther(scene, "isAny");
    expect(further).toEqual([
      {
        id: "tags:also:isAny:1",
        label: "tags is any of nvme",
        clear: {
          id: "tags:also:isAny:1:clear",
          label: "Clear tags is any of nvme",
          href: "/m?tags=gpu&page=1&size=50",
        },
        name: "tags__isAny__1",
        values: ["nvme"],
      },
    ]);
    expect(acts).toEqual([
      {
        id: "tags:also:isAny:1:clear",
        kind: "edit",
        edit: {
          remove: [{ field: "tags", operator: "isAny", nth: 1 }],
          add: [],
        },
        focus: "filters",
      },
    ]);
  });

  it("submits none without an address, and reads presence as a phrase", () => {
    const scene = createFiltersScene(
      { field: "owner", kind: "presence" },
      "owner__isSet=true&owner__isSet__1=false",
    );
    const { further } = presentFurther({ ...scene, hasHref: false }, "isSet");
    expect(further).toMatchObject([
      { label: "owner has a value", name: null, values: ["true"] },
    ]);
  });
});
