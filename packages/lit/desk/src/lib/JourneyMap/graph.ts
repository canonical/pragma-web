import type { Journey } from "./types.js";

/** A job has one endpoint per visit, including returns within a journey. */
export function journeyGraph(
  journeys: readonly Journey[],
  jobs: readonly string[],
) {
  const people = [...new Set(journeys.map((j) => j.persona))];
  const routes = people.flatMap((person) =>
    journeys.filter((j) => j.persona === person),
  );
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
  const height = Math.max(total, 78 * routes.length);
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
  const personY = new Map(
    people.map((person) => {
      const matches = routes.filter((r) => r.persona === person);
      return [
        person,
        matches.reduce((sum, r) => sum + (routeY.get(r) ?? 0), 0) /
          matches.length,
      ];
    }),
  );
  return { height, endpoints, routeY, personY };
}
