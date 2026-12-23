/**
 * Story fixtures for an LXD-shaped instance list: containers and virtual
 * machines in one collection, each field scoped to the type that carries
 * it.
 */

import { createCollection } from "../../../src/lib/index.js";
import type { Workload } from "./types.js";

/**
 * Six instances, both types represented.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const storyWorkloads: readonly Workload[] = [
  {
    id: "w-1",
    name: "web",
    type: "container",
    image: "ubuntu/24.04",
    host: { region: "eu-west" },
  },
  { id: "w-2", name: "db", type: "vm", cores: 8, host: { region: "eu-west" } },
  {
    id: "w-3",
    name: "cache",
    type: "container",
    image: "alpine/3.20",
    host: { region: "us-east" },
  },
  {
    id: "w-4",
    name: "build",
    type: "vm",
    cores: 16,
    host: { region: "us-east" },
  },
  {
    id: "w-5",
    name: "proxy",
    type: "container",
    image: "debian/12",
    host: { region: "eu-west" },
  },
  { id: "w-6", name: "ci", type: "vm", cores: 4, host: { region: "us-east" } },
];

/**
 * The instance collection: `image` is a container's, `cores` a VM's, and
 * `host.region` a nested field of both.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const workloadCollection = createCollection({
  identify: (workload: Workload) => workload.id,
  fields: [
    { field: "name", kind: "text", label: "Name" },
    {
      field: "type",
      kind: "choices",
      label: "Type",
      options: ["container", "vm"],
    },
    { field: "image", kind: "text", label: "Image", appliesTo: ["container"] },
    {
      field: "cores",
      kind: "number",
      label: "Cores",
      min: 1,
      appliesTo: ["vm"],
    },
    { field: "host.region", kind: "text", label: "Region" },
  ],
  discriminator: "type",
});
