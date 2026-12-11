/** @module The application's GraphQL data: its Relay environments and mock schema. */

export { default as createEnvironment } from "./createEnvironment.js";
export { default as createServerEnvironment } from "./createServerEnvironment.js";
export { default as readGraphqlUrl } from "./readGraphqlUrl.js";
export { hasServerAnswer } from "./serverAnswers.js";
export type { ReplayRecords } from "./types.js";
