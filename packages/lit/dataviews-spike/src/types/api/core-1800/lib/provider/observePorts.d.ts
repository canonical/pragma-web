import type { PortsObservation, PortsObservationConfig } from "./types.js";
/**
 * One ref-counted observation over several ports: the first observer
 * starts every port in order and the last release stops them in reverse,
 * so no port sees a transition another port's stop caused. Each release
 * counts once, however often it is called, so a second call from one
 * observer never releases another's hold.
 *
 * A port that cannot start — a location whose write throws — leaves the
 * ones before it stopped, not running for nobody, and the observer whose
 * start failed holds nothing.
 *
 * @note Impure by design: observing starts the ports, which subscribe.
 */
export default function observePorts(config: PortsObservationConfig): PortsObservation;
