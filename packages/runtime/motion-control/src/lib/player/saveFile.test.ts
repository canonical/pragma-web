// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import saveFile from "./saveFile.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("saveFile", () => {
  it("presses a link to the bytes, under the name given, and leaves nothing behind", () => {
    let made: Blob | undefined;
    const create = vi
      .spyOn(URL, "createObjectURL")
      .mockImplementation((blob) => {
        made = blob as Blob;
        return "blob:one";
      });
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const pressed: { href: string; download: string; inPage: boolean }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      pressed.push({
        href: this.href,
        download: this.download,
        inPage: this.isConnected,
      });
    });
    saveFile(Uint8Array.from([71, 73, 70]), "remove.gif", "image/gif");
    expect(create).toHaveBeenCalledTimes(1);
    expect(made?.type).toBe("image/gif");
    expect(made?.size).toBe(3);
    expect(pressed).toEqual([
      { href: "blob:one", download: "remove.gif", inPage: true },
    ]);
    expect(document.querySelector("a")).toBeNull();
    expect(revoke).toHaveBeenCalledWith("blob:one");
  });
});
