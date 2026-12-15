import type { NamedNode } from "@canonical/anatomy-dsl";
export declare const components: string[];
export declare function readSpec(component: string): NamedNode;
export declare function validate(component: string, text: string): NamedNode;
