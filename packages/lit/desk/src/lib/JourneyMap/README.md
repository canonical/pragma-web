# Journey map

Import `@canonical/lit-desk/JourneyMap`. Each journey has a goal and an ordered sequence of jobs. Use `persona: "Reviewer"` for one person or `personas: ["Reviewer", "Editor"]` for a shared goal. Each name has its own connection to the same journey. Reusing the same job name connects journeys. Supply jobs separately to include uncovered work. The default slot stays visible without data.

```html
<desk-journey-map label="Find a decision">
  <a href="plan.html#review">Read the review</a>
</desk-journey-map>
<script>
  const map = document.querySelector("desk-journey-map");
  map.jobs = ["Search", "Read", "Respond"];
  map.journeys = [{
    id: "J1", label: "Check what changed", personas: ["Reviewer", "Editor"],
    proposed: true,
    steps: [{job:"Search"}, {job:"Read", frame:"plan.html#review"}]
  }];
</script>
```

The default `view="graph"` connects personas to their journeys and jobs. Select any node to trace connections and read the matching sequences below. Each visit has its own number, so returning to a job keeps both positions. Dashed connectors mark proposed journeys. Unmapped jobs stay visible without edges.

Use view="lines" for order or view="grid" for coverage. Select a job to locate other occurrences. The optional frame is an ordinary link. A step can include a note. Replace arrays to publish updates.
