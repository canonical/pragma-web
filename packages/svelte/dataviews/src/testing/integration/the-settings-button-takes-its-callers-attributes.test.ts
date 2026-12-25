// @vitest-environment jsdom
import {
  createRecordingNavigation,
  installPopoverStandIn,
} from "@canonical/dataviews-core/testing";
import {
  type ComponentProps,
  flushSync,
  hydrate,
  mount,
  tick,
  unmount,
} from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ControlsPage,
  createFixtureProvider,
  loadServerPage,
  readDrawing,
} from "../../../testing/index.js";

type MenuProps = NonNullable<ComponentProps<typeof ControlsPage>["menu"]>;

/** The settings button, and the panel that stands right after it. */
const readMenu = (page: ParentNode) => {
  const button = page.querySelector<HTMLButtonElement>(
    "button.data-table-settings-menu",
  );
  const panel = button?.nextElementSibling;
  if (!button || !(panel instanceof HTMLElement)) {
    throw new Error("The page draws no settings menu.");
  }
  return { button, panel };
};

/** Expect the panel to stand by the button, whatever else the button's style says. */
const expectAnchored = ({ button, panel }: ReturnType<typeof readMenu>) => {
  const anchor = button.style.getPropertyValue("anchor-name");
  expect(anchor).toMatch(/^--.+-panel$/);
  expect(panel.style.getPropertyValue("position-anchor")).toBe(anchor);
};

const pressArrowDown = async (button: HTMLButtonElement): Promise<void> => {
  button.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }),
  );
  // The panel tells of its toggle a moment after it.
  await tick();
};

describe("the settings button takes its caller's attributes", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  let uninstallPopovers: () => void;
  beforeEach(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
    uninstallPopovers();
  });

  const mountMenu = (menu: MenuProps) => {
    page = mount(ControlsPage, {
      target: container,
      props: { provider: createFixtureProvider(), menu },
    });
    flushSync();
    return readMenu(container);
  };

  it("carries them from the server, through hydration", async () => {
    const props = {
      provider: createFixtureProvider(
        createRecordingNavigation({ href: "/machines", params: "" }).navigation,
      ),
      menu: {
        id: "columns",
        class: "wide",
        style: "color: red; anchor-name: --theirs;",
      },
    };
    const expectCarried = ({ button, panel }: ReturnType<typeof readMenu>) => {
      expect(button.id).toBe("columns");
      expect(button.classList.contains("wide")).toBe(true);
      expect(button.style.color).toBe("red");
      expectAnchored({ button, panel });
    };
    const render = await loadServerPage("renderControlsPage");
    container.innerHTML = render(props);
    const served = readDrawing(container);
    const { button } = readMenu(container);
    expectCarried(readMenu(container));

    const apart = document.createElement("div");
    const afresh = mount(ControlsPage, { target: apart, props });
    expect(readDrawing(apart)).toBe(served);
    unmount(afresh);

    page = hydrate(ControlsPage, { target: container, props });
    expect(readDrawing(container)).toBe(served);
    flushSync();
    expect(readMenu(container).button).toBe(button);
    expectCarried(readMenu(container));
  });

  it.each<[string, MenuProps, unknown]>([
    ["the caller's id", { id: "columns", style: "color: red" }, "columns"],
    ["an id of its own", {}, expect.stringMatching(/-trigger$/)],
  ])("names its menu, and takes the focus back, by %s", async (_, menu, id) => {
    const { button, panel } = mountMenu(menu);
    expect(button.id).toEqual(id);
    expectAnchored({ button, panel });
    // The focus is not on the button as the menu opens, as after a press in
    // Safari, so nothing but the button's id says where it goes back to.
    await pressArrowDown(button);
    expect(
      panel.querySelector('[role="menu"]')?.getAttribute("aria-labelledby"),
    ).toBe(button.id);
    expect(panel.contains(document.activeElement)).toBe(true);

    panel.hidePopover();
    await tick();
    expect(document.activeElement).toBe(button);
  });

  it("hands the caller each key first, who can keep it from the menu", async () => {
    const onkeydown = vi.fn<(event: KeyboardEvent) => void>();
    onkeydown.mockImplementationOnce((event) => event.preventDefault());
    const { button, panel } = mountMenu({ onkeydown });
    await pressArrowDown(button);
    expect(onkeydown).toHaveBeenCalledTimes(1);
    expect(panel.matches(":popover-open")).toBe(false);

    await pressArrowDown(button);
    expect(onkeydown).toHaveBeenCalledTimes(2);
    expect(panel.matches(":popover-open")).toBe(true);
  });
});
