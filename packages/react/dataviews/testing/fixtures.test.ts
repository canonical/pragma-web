/**
 * The shared fixtures every suite builds from: each one means what its name
 * says, and the tables are complete, so a suite that reads one is not misled.
 */

import { buildMachine, machines } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import {
  COUNTED_EXACTLY,
  FACETED_FILTER_STORIES,
  MACHINE_CAPABILITIES,
  MACHINE_DECLARATION,
  RACK_COLLECTION,
  RACKED_MACHINE_COLLECTION,
  SERVER_RENDER_HREF,
  WORKLOAD_RECORDS,
  WORKLOAD_RETYPED,
} from "./fixtures.js";

describe("fixtures", () => {
  describe("COUNTED_EXACTLY", () => {
    it("counts exactly", () => {
      expect(COUNTED_EXACTLY.matched).toBe("exact");
    });
  });

  describe("MACHINE_DECLARATION and MACHINE_CAPABILITIES", () => {
    it("filter, search and order by name alone", () => {
      expect(MACHINE_DECLARATION.search).toEqual(["name"]);
      expect(MACHINE_CAPABILITIES.sort.fields).toEqual(["name"]);
      expect(MACHINE_CAPABILITIES.sort.terms).toBe(1);
    });
  });

  describe("RACK_COLLECTION", () => {
    it("declares racks by zone", () => {
      expect(RACK_COLLECTION.schema.fieldNames).toEqual(["zone"]);
      expect(RACK_COLLECTION.identify({ id: "r-1" })).toBe("r-1");
    });
  });

  describe("RACKED_MACHINE_COLLECTION", () => {
    it("declares the machine records by name, apart from the machines", () => {
      expect(RACKED_MACHINE_COLLECTION.schema.fieldNames).toEqual(["name"]);
      expect(RACKED_MACHINE_COLLECTION).not.toBe(machines);
      expect(
        RACKED_MACHINE_COLLECTION.identify(buildMachine("m-1", "alpha")),
      ).toBe("m-1");
    });
  });

  describe("SERVER_RENDER_HREF", () => {
    it("is a location carrying a filter, a sort and a window", () => {
      const params = new URL(SERVER_RENDER_HREF, "https://example.com")
        .searchParams;
      expect([...params.keys()]).toEqual(["status", "sort", "page", "size"]);
    });
  });

  describe("FACETED_FILTER_STORIES", () => {
    it("names the Filters stories that draw facets", () => {
      expect([...FACETED_FILTER_STORIES]).toContain("CountsBesideOptions");
    });
  });

  describe("WORKLOAD_RECORDS", () => {
    it("lists one workload of each type", () => {
      expect(WORKLOAD_RECORDS.map(({ type }) => type)).toEqual([
        "container",
        "vm",
      ]);
    });
  });

  describe("WORKLOAD_RETYPED", () => {
    it("is the first workload's id on a virtual machine", () => {
      expect(WORKLOAD_RETYPED).toMatchObject({ id: "w-1", type: "vm" });
    });
  });
});
