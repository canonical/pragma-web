import { afterEach, describe, expect, it } from "vitest";
import "./JourneyMap.js";

async function mount() {
  const map = document.createElement("desk-journey-map");
  map.journeys = [
    {
      id: "J1",
      label: "One",
      persona: "Reader",
      steps: [
        { job: "Find", frame: "#found" },
        { job: "Open" },
        { job: "Find" },
      ],
    },
    {
      id: "J2",
      label: "Two",
      persona: "Keeper",
      steps: [{ job: "Open" }, { job: "Keep", frame: "javascript:alert(1)" }],
      proposed: true,
    },
  ];
  map.jobs = ["Find", "Share"];
  map.view = "lines";
  document.body.append(map);
  await map.updateComplete;
  return map;
}

describe("desk-journey-map", () => {
  afterEach(() => document.body.replaceChildren());
  it("traces people, journeys and individual visits to a shared job", async () => {
    const map = await mount();
    map.view = "graph";
    await map.updateComplete;
    const root = map.shadowRoot!;
    expect(root.querySelectorAll(".person")).toHaveLength(2);
    expect(root.querySelectorAll(".route")).toHaveLength(2);
    expect(root.querySelectorAll(".job")).toHaveLength(4);
    expect(root.querySelectorAll(".order")).toHaveLength(5);
    expect(root.querySelectorAll("path")).toHaveLength(7);
    expect(root.querySelectorAll("path[data-proposed=true]")).toHaveLength(3);
    const click = async (selector: string) => {
      root.querySelector<HTMLButtonElement>(selector)!.click();
      await map.updateComplete;
    };
    await click(".person");
    expect(root.querySelectorAll("article")).toHaveLength(1);
    await click('.job[title="Open"]');
    expect(root.querySelectorAll("article")).toHaveLength(2);
    expect(root.querySelectorAll("path[data-hit=true]")).toHaveLength(4);
    await click(".route");
    expect(map.selected).toBeUndefined();
    expect(root.querySelectorAll(".order[data-hit=true]")).toHaveLength(3);
    await click(".summary button");
    expect(root.querySelectorAll("article")).toHaveLength(0);
  });
  it("connects several people to one journey without repeating visits", async () => {
    const map = await mount();
    map.view = "graph";
    map.journeys = [
      {
        id: "J",
        label: "Publish",
        personas: ["Author", "Reviewer", "Author"],
        steps: [{ job: "Open" }],
      },
    ];
    await map.updateComplete;
    const root = map.shadowRoot!;
    const people = root.querySelectorAll<HTMLButtonElement>(".person");
    expect(people).toHaveLength(2);
    expect(
      Number.parseFloat(people[1].style.top) -
        Number.parseFloat(people[0].style.top),
    ).toBeGreaterThanOrEqual(64);
    expect(root.querySelectorAll(".route")).toHaveLength(1);
    expect(root.querySelectorAll(".order")).toHaveLength(1);
    expect(root.querySelectorAll("path")).toHaveLength(3);
    for (const person of people) {
      person.click();
      await map.updateComplete;
      expect(root.querySelectorAll("article")).toHaveLength(1);
      expect(root.querySelectorAll("path[data-hit=true]")).toHaveLength(2);
    }
    root.querySelector<HTMLButtonElement>(".route")!.click();
    await map.updateComplete;
    expect(root.querySelectorAll(".person[data-hit=true]")).toHaveLength(2);
    expect(root.querySelectorAll("path[data-hit=true]")).toHaveLength(3);
    map.view = "grid";
    await map.updateComplete;
    expect(root.querySelector("thead")?.textContent).toContain(
      "Author, Reviewer",
    );
  });
  it("counts unique jobs and identifies a gap", async () => {
    const map = await mount();
    expect(map.shadowRoot?.querySelector(".summary")?.textContent).toContain(
      "4 jobs · 1 unmapped",
    );
    expect(map.shadowRoot?.querySelector("footer")?.textContent).toContain(
      "Share",
    );
    expect(map.shadowRoot?.querySelectorAll("article")).toHaveLength(2);
    expect(
      map.shadowRoot?.querySelector("article small")?.textContent,
    ).toContain("Proposed");
  });
  it("traces every occurrence and retains selection in the matrix", async () => {
    const map = await mount();
    map.shadowRoot
      ?.querySelector("li button")
      ?.dispatchEvent(new MouseEvent("click"));
    await map.updateComplete;
    expect(map.selected).toBe("Find");
    expect(
      map.shadowRoot?.querySelectorAll('li button[aria-pressed="true"]'),
    ).toHaveLength(2);
    map.view = "grid";
    await map.updateComplete;
    const cells = map.shadowRoot?.querySelectorAll('tr[data-active="true"] td');
    expect(cells?.[0].textContent).toContain("1");
    expect(cells?.[0].textContent).toContain("3");
    expect(cells?.[1].textContent).toContain("—");
    map.shadowRoot
      ?.querySelector<HTMLButtonElement>(".summary button")
      ?.click();
    expect(map.selected).toBeUndefined();
  });
  it("exposes usable frame links and leaves unsafe destinations as text", async () => {
    const map = await mount();
    for (const mode of ["lines", "grid"] as const) {
      map.view = mode;
      await map.updateComplete;
      expect(map.shadowRoot?.querySelectorAll("a")).toHaveLength(1);
      expect(map.shadowRoot?.querySelector("a")?.getAttribute("href")).toBe(
        "#found",
      );
    }
  });
  it("keeps a plain alternative and renders blank steps without throwing", async () => {
    const map = document.createElement("desk-journey-map");
    map.innerHTML = "<p>Read the workflow.</p>";
    document.body.append(map);
    await map.updateComplete;
    expect(map.shadowRoot?.querySelector("slot")).toBeTruthy();
    expect(map.querySelector("p")?.textContent).toContain("Read");
    map.journeys = [{ id: "A", persona: "Writer", label: "TBD", steps: [] }];
    await map.updateComplete;
    expect(map.shadowRoot?.textContent).toContain("No steps");
  });
});
