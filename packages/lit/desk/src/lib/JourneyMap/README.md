# Journey map

Import `@canonical/lit-desk/JourneyMap`. Each journey gives a persona a goal and an ordered sequence of jobs. Reusing the same job name connects journeys. Supply jobs separately to include uncovered work. The default slot stays visible without data.

```html
<desk-journey-map label="Find a decision">
  <a href="plan.html#review">Read the review</a>
</desk-journey-map>
<script>
  const map = document.querySelector("desk-journey-map");
  map.jobs = ["Search", "Read", "Respond"];
  map.journeys = [{
    id: "J1", label: "Check what changed", persona: "Reviewer",
    proposed: true,
    steps: [{job:"Search"}, {job:"Read", frame:"plan.html#review"}]
  }];
</script>
```

Use view="lines" for order or view="grid" for coverage. Select a job to locate other occurrences. The optional frame is an ordinary link. A step can include a note. Replace arrays to publish updates.
