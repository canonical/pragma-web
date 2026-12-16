/**
 * What React Flow reads of the browser that jsdom lacks: a matrix for the
 * viewport's zoom. Imported for its effect by a test that draws the canvas.
 */

class DOMMatrixReadOnlyStub {
  readonly m22 = 1;
}

(globalThis as { DOMMatrixReadOnly?: unknown }).DOMMatrixReadOnly ??=
  DOMMatrixReadOnlyStub;
