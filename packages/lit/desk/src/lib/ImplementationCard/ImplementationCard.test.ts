import { afterEach, expect, it } from "vitest";
import "./ImplementationCard.js";
import type { ImplementationCard } from "./types.js";

afterEach(() => document.body.replaceChildren());

const card: ImplementationCard = {
  unit: "build:B2",
  title: "Read a record",
  version: "2",
  amends: "1",
  goal: "A page shows one record read from disk.",
  inScope: ["The reader", "Its error message"],
  outOfScope: ["Writing records"],
  acceptance: [
    "A valid file shows its fields.",
    "A broken file shows one message.",
  ],
  dependsOn: ["build:B1", "spec:S3"],
  governedBy: [
    "Records are read-only",
    { label: "File layout", href: "#layout" },
  ],
  openQuestions: ["Which encodings are read?"],
  estimate: "2 days",
  risks: ["Large files block the page."],
};

it("shows its own content until it is given a card", async () => {
  const el = document.createElement("desk-implementation-card");
  el.innerHTML = "<p>Read a record</p>";
  document.body.append(el);
  await el.updateComplete;
  expect(el.shadowRoot?.querySelector("slot")).toBeTruthy();
  expect(el.shadowRoot?.querySelector("article")).toBeNull();
});

it("shows the fields of a card and says that it needs approval", async () => {
  const el = document.createElement("desk-implementation-card");
  el.card = card;
  document.body.append(el);
  await el.updateComplete;
  const root = el.shadowRoot;
  const text = (selector: string) =>
    root?.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim();
  expect(text("h2")).toBe("Read a record");
  expect(text("header .unit")).toBe("build:B2");
  expect(text(".version")).toBe("Version 2 · amends 1");
  expect(text(".approval")).toBe("Needs approval");
  expect(text(".goal")).toBe(card.goal);
  expect(root?.querySelectorAll(".scope:not(.out) li")).toHaveLength(2);
  expect(root?.querySelectorAll(".out li")).toHaveLength(1);
  expect(root?.querySelectorAll(".criteria li")).toHaveLength(2);
  expect(root?.querySelectorAll(".questions li")).toHaveLength(1);
  expect(root?.querySelector(".rulings a")?.getAttribute("href")).toBe(
    "#layout",
  );
  expect(root?.querySelector(".depends a")).toBeNull();
  expect(root?.querySelector("slot")).toBeNull();
});

it("names the approver, links units, and leaves out what a card does not state", async () => {
  const el = document.createElement("desk-implementation-card");
  el.card = {
    unit: "B1",
    version: "1",
    goal: "Set up",
    approvedBy: "the owner",
    dependsOn: ["A0"],
  };
  el.hrefFor = (unit) => "#" + unit;
  document.body.append(el);
  await el.updateComplete;
  const root = el.shadowRoot;
  const approval = root?.querySelector(".approval");
  expect(approval?.textContent).toBe("Approved by the owner");
  expect(approval?.getAttribute("data-approved")).toBe("true");
  // With no title the id stands alone and is not repeated as a heading.
  expect(root?.querySelector("h2")).toBeNull();
  expect(root?.querySelector("header .unit")?.textContent).toBe("B1");
  expect(root?.querySelector(".depends a")?.getAttribute("href")).toBe("#A0");
  expect(
    root?.querySelector(".questions, .scope, .criteria, .risks, .estimate"),
  ).toBeNull();
});
