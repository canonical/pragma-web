type ChainParticipant = {
  onOwnershipStolen: () => void;
};

/** Keeps chaining active while a tooltip owns it. */
export class ChainingManager {
  #currentOwner: ChainParticipant | null = null;

  get chaining() {
    return this.#currentOwner !== null;
  }

  /** Calls onOwnershipStolen on the previous tooltip when ownership changes. */
  acquire(newOwner: ChainParticipant): () => void {
    if (this.#currentOwner !== newOwner)
      this.#currentOwner?.onOwnershipStolen();

    this.#currentOwner = newOwner;

    // released flag to ensure the release function is only executed once.
    let released = false;

    return () => {
      if (released) return;
      released = true;

      if (this.#currentOwner === newOwner) this.#currentOwner = null;
    };
  }
}
