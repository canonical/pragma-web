import type { Journey } from "./types.js";

export function peopleFor(journey: Journey): string[] {
  return [...new Set(journey.personas ?? [journey.persona])];
}

/** A job has one endpoint per visit, including returns within a journey. */
export function journeyGraph(
  journeys: readonly Journey[],
  jobs: readonly string[],
) {
  const participants = new Map(journeys.map((j) => [j, peopleFor(j)]));
  const people = [...new Set([...participants.values()].flat())];
  const rankOf = new Map(people.map((name, i) => [name, i]));
  // Place shared goals between their participants without duplicating visits.
  const routes = [...participants]
    .map(([route, names]) => ({
      route,
      rank: names.length
        ? names.reduce((sum, name) => sum + (rankOf.get(name) ?? 0), 0) /
          names.length
        : people.length,
    }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ route }) => route);
  // Group visits once, then order jobs by the average position of their
  // journeys. This reduces crossings without changing any step numbers.
  const visits = new Map<
    string,
    { route: Journey; job: string; order: number; rank: number }[]
  >();
  routes.forEach((route, rank) => {
    route.steps.forEach(({ job }, i) => {
      const ports = visits.get(job) ?? [];
      ports.push({ route, job, order: i + 1, rank });
      visits.set(job, ports);
    });
  });
  const targets = jobs
    .map((job) => {
      const ports = visits.get(job) ?? [];
      return {
        job,
        ports,
        rank: ports.length
          ? ports.reduce((sum, p) => sum + p.rank, 0) / ports.length
          : routes.length,
      };
    })
    .sort((a, b) => a.rank - b.rank);
  const visitPitch = 21;
  const jobHeight = (n: number) => Math.max(36, n * visitPitch);
  const size = (n: number) => jobHeight(n) + 7;
  const total = targets.reduce((sum, t) => sum + size(t.ports.length), 0);
  const pitch = 64;
  const height = Math.max(total, 78 * routes.length, pitch * people.length);
  const gap = targets.length ? (height - total) / targets.length : 0;
  let y = 0;
  const endpoints = targets.map(({ job, ports }) => {
    const span = size(ports.length) + gap;
    const center = y + span / 2;
    y += span;
    return {
      job,
      center,
      jobHeight: jobHeight(ports.length),
      ports: ports.map((visit, i) => ({
        ...visit,
        y: center + (i - (ports.length - 1) / 2) * visitPitch,
      })),
    };
  });
  const center = (i: number, n: number) => (height * (i + 0.5)) / n;
  const routeY = new Map(routes.map((r, i) => [r, center(i, routes.length)]));
  // Prefer the mean of each person's goals. Reserve a slot for everyone
  // below, including when several people share exactly the same journeys.
  const anchors = people
    .map((name) => {
      const matches = routes.filter((r) => participants.get(r)?.includes(name));
      return {
        name,
        y:
          matches.reduce((sum, r) => sum + (routeY.get(r) ?? 0), 0) /
          matches.length,
      };
    })
    .sort((a, b) => a.y - b.y);
  const personY = new Map<string, number>();
  let next = pitch / 2;
  for (const [i, { name, y }] of anchors.entries()) {
    const last = height - (anchors.length - i - 0.5) * pitch;
    const top = Math.min(last, Math.max(next, y));
    personY.set(name, top);
    next = top + pitch;
  }
  return { height, endpoints, routeY, personY, participants };
}
