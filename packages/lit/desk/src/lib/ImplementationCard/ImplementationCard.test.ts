import { afterEach, expect, it } from "vitest";
import "./ImplementationCard.js";
import type { ImplementationCard } from "./types.js";

afterEach(() => document.body.replaceChildren());

const card: ImplementationCard = {
  unit: "build:B2",
  title: "Read a record",
  version: "2",
  supersedes: "version 1",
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
  expect(text(".version")).toBe("Version 2 · supersedes version 1");
  expect(text(".approval")).toBe("Needs approval");
  expect(text(".goal")).toBe(card.goal);
  expect(root?.querySelectorAll('[data-field="inScope"] li')).toHaveLength(2);
  expect(root?.querySelectorAll('[data-field="outOfScope"] li')).toHaveLength(
    1,
  );
  expect(root?.querySelectorAll('[data-field="acceptance"] li')).toHaveLength(
    2,
  );
  expect(
    root?.querySelectorAll('[data-field="openQuestions"] li'),
  ).toHaveLength(1);
  expect(
    root?.querySelector('[data-field="governedBy"] a')?.getAttribute("href"),
  ).toBe("#layout");
  expect(root?.querySelector('[data-field="dependsOn"] a')).toBeNull();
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
  expect(approval?.getAttribute("data-state")).toBe("approved");
  // With no title the id stands alone and is not repeated as a heading.
  expect(root?.querySelector("h2")).toBeNull();
  expect(root?.querySelector("header .unit")?.textContent).toBe("B1");
  expect(
    root?.querySelector('[data-field="dependsOn"] a')?.getAttribute("href"),
  ).toBe("#A0");
  expect(root?.querySelectorAll(".field")).toHaveLength(1);
});

it("shows any other field under its key, in the card's own order, with headings a page can replace", async () => {
  const el = document.createElement("desk-implementation-card");
  el.card = {
    unit: "K1",
    version: "1",
    kind: "pull request",
    goal: "Every word has one home.",
    where: "The vocabulary repository",
    inScope: ["The words"],
    estimate: "One pull request",
    graphNodes: ["J", "B1"],
    risks: [],
  };
  el.labels = { inScope: "Brings together", graphNodes: "Tasks of the graph" };
  document.body.append(el);
  await el.updateComplete;
  const root = el.shadowRoot;
  expect(root?.querySelector(".kind")?.textContent).toBe("pull request");
  expect(
    Array.from(root?.querySelectorAll(".field h3") ?? [], (h) => h.textContent),
  ).toEqual(["Where", "Brings together", "Estimate", "Tasks of the graph"]);
  expect(root?.querySelector('[data-field="where"] p')?.textContent).toBe(
    "The vocabulary repository",
  );
  expect(root?.querySelectorAll('[data-field="graphNodes"] li')).toHaveLength(
    2,
  );
});

it("marks a superseded card and keeps it readable", async () => {
  const el = document.createElement("desk-implementation-card");
  el.card = {
    unit: "K1",
    version: "1",
    goal: "Every word has one home.",
    approvedBy: "the owner",
    supersededBy: { label: "version 2", href: "#K1-2" },
  };
  document.body.append(el);
  await el.updateComplete;
  const approval = el.shadowRoot?.querySelector(".approval");
  expect(approval?.getAttribute("data-state")).toBe("superseded");
  expect(approval?.textContent).toBe("Superseded by version 2");
  expect(approval?.querySelector("a")?.getAttribute("href")).toBe("#K1-2");
  expect(
    el.shadowRoot?.querySelector("article")?.hasAttribute("data-superseded"),
  ).toBe(true);
});
