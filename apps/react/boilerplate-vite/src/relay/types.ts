import type { RelayReplayRecord } from "relay-runtime-network";

/** The responses a server request captured, as the browser replays them. */
export type ReplayRecords = readonly RelayReplayRecord[];
