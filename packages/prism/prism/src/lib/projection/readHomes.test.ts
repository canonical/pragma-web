import { route } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import readHomes from "./readHomes.js";

const page = () => null;

describe("readHomes", () => {
  it("reads the class each home route shows", () => {
    const routes = {
      component: route({
        url: "/components/:uri",
        content: page,
        meta: { home: "ds:Component" },
      }),
      token: route({
        url: "/tokens/:uri/source",
        content: page,
        meta: { home: "https://ds.canonical.com/Token" },
      }),
      other: route({ url: "/other", content: page }),
    };

    expect([...readHomes(routes)]).toEqual([
      ["ds:Component", "component"],
      ["https://ds.canonical.com/Token", "token"],
    ]);
  });

  it("refuses a home route with another param beside :uri", () => {
    const routes = {
      component: route({
        url: "/:tier/components/:uri",
        content: page,
        meta: { home: "ds:Component" },
      }),
    };

    expect(() => readHomes(routes)).toThrow(
      'route "component" is home to "ds:Component" but must take exactly one param, :uri (/:tier/components/:uri)',
    );
  });

  it("reads each route table once", () => {
    const routes = {
      component: route({
        url: "/components/:uri",
        content: page,
        meta: { home: "ds:Component" },
      }),
    };

    expect(readHomes(routes)).toBe(readHomes(routes));
  });

  it("refuses a home route without a :uri param", () => {
    const routes = {
      component: route({
        url: "/components/:id",
        content: page,
        meta: { home: "ds:Component" },
      }),
    };

    expect(() => readHomes(routes)).toThrow(
      'route "component" is home to "ds:Component" but must take exactly one param, :uri (/components/:id)',
    );
  });

  it("refuses a meta.home that is not a class name", () => {
    const routes = {
      component: route({
        url: "/components/:uri",
        content: page,
        meta: { home: 42 },
      }),
    };

    expect(() => readHomes(routes)).toThrow(
      'route "component" has a meta.home that is not a class name',
    );
  });

  it("refuses two routes home to one class", () => {
    const routes = {
      one: route({
        url: "/one/:uri",
        content: page,
        meta: { home: "ds:Component" },
      }),
      two: route({
        url: "/two/:uri",
        content: page,
        meta: { home: "ds:Component" },
      }),
    };

    expect(() => readHomes(routes)).toThrow(
      'class "ds:Component" is claimed by both "one" and "two"',
    );
  });
});
