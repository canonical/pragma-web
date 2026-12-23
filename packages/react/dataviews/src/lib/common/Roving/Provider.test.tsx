import { render, renderHook, screen } from "@testing-library/react";
import { type ReactNode, useContext } from "react";
import { describe, expect, it } from "vitest";
import Context from "./Context.js";
import Provider from "./Provider.js";

describe("RovingProvider", () => {
  it("renders its children and nothing else", () => {
    const { container } = render(
      <Provider activeItem="a">
        <span>child</span>
      </Provider>,
    );
    expect(screen.getByText("child")).toBeInTheDocument();
    expect(container.innerHTML).toBe("<span>child</span>");
  });

  it("shares the control that holds the stop", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Provider activeItem="b">{children}</Provider>
    );
    const { result } = renderHook(() => useContext(Context), { wrapper });
    expect(result.current).toBe("b");
  });
});
